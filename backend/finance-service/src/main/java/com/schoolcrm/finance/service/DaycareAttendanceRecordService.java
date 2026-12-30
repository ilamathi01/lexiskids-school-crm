package com.schoolcrm.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.schoolcrm.finance.client.AcademicClient;
import com.schoolcrm.finance.entity.DaycareAttendanceRecord;
import com.schoolcrm.finance.entity.ServicePayment;
import com.schoolcrm.finance.repository.ServicePaymentRepository;
import com.schoolcrm.finance.repository.DaycareAttendanceRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class DaycareAttendanceRecordService {
    private final DaycareAttendanceRecordRepository repository;
    private final AcademicClient academicClient;
    private final ObjectMapper mapper;
    private final ServicePaymentRepository payments;
    private final ServicePaymentService servicePaymentService;

    public DaycareAttendanceRecordService(
            DaycareAttendanceRecordRepository repository,
            AcademicClient academicClient,
            ObjectMapper mapper,
            ServicePaymentRepository payments,
            ServicePaymentService servicePaymentService) {
        this.repository = repository;
        this.academicClient = academicClient;
        this.mapper = mapper;
        this.payments = payments;
        this.servicePaymentService = servicePaymentService;
    }

    @Transactional(readOnly = true)
    public List<JsonNode> findAll(LocalDate date) {
        List<DaycareAttendanceRecord> rows = date == null
                ? repository.findAllByOrderByAttendanceDateDesc()
                : repository.findByAttendanceDateOrderByIdAsc(date);
        return rows.stream().map(this::toJson).toList();
    }

    public JsonNode createOrReplace(String id, JsonNode payload) {
        if (id == null || id.isBlank() || id.length() > 80 || payload == null || !payload.isObject()) {
            throw new IllegalArgumentException("A valid attendance id and object payload are required");
        }
        String payloadId = text(payload, "id");
        if (!id.equals(payloadId)) {
            throw new IllegalArgumentException("Payload id does not match the request id");
        }

        Long studentId;
        LocalDate date;
        try {
            studentId = Long.valueOf(text(payload, "studentId"));
            date = LocalDate.parse(text(payload, "date"));
        } catch (Exception ex) {
            throw new IllegalArgumentException("A valid numeric studentId and YYYY-MM-DD date are required");
        }
        if (!academicClient.existsStudent(studentId)) {
            throw new IllegalArgumentException("Student not found");
        }
        boolean billingOnly = payload.hasNonNull("billingDetails");
        if (text(payload, "checkIn").isBlank() && !billingOnly) {
            throw new IllegalArgumentException("Check-in time is required for an attendance session");
        }

        try {
            String serialized = mapper.writeValueAsString(payload);
            DaycareAttendanceRecord record = repository.findById(id)
                    .orElseGet(() -> new DaycareAttendanceRecord(id, studentId, date, serialized));
            record.setStudentId(studentId);
            record.setAttendanceDate(date);
            record.setPayload(serialized);
            return toJson(repository.save(record));
        } catch (Exception ex) {
            if (ex instanceof IllegalArgumentException iae) throw iae;
            throw new IllegalStateException("Unable to persist daycare attendance", ex);
        }
    }

    /**
     * Persists the payment and linked billing record in one database transaction.
     * receiptNumber is the idempotency key. A retry is accepted only when it is
     * byte-for-byte equivalent at the business-data level to the committed request.
     */
    public JsonNode createPaymentAndBilling(JsonNode request) {
        if (request == null || !request.isObject()
                || !request.path("payment").isObject()
                || !request.path("attendance").isObject()) {
            throw new IllegalArgumentException("Payment and attendance objects are required");
        }

        JsonNode paymentNode = request.path("payment");
        JsonNode attendanceNode = request.path("attendance");
        String receipt = text(paymentNode, "receiptNumber").trim();
        String attendanceId = text(attendanceNode, "id").trim();
        if (receipt.isBlank() || receipt.length() > 80 || !receipt.equals(attendanceId)) {
            throw new IllegalArgumentException("A valid receiptNumber matching attendance id is required");
        }

        ServicePayment payment;
        try {
            payment = mapper.treeToValue(paymentNode, ServicePayment.class);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Invalid daycare payment payload", ex);
        }
        if (!"DAYCARE".equalsIgnoreCase(payment.getServiceType())) {
            throw new IllegalArgumentException("serviceType must be DAYCARE");
        }
        if (payment.getPaymentDate() == null) {
            throw new IllegalArgumentException("paymentDate is required for daycare payments");
        }
        if (payment.getAmount() == null || payment.getAmount().compareTo(BigDecimal.ZERO) <= 0
                || payment.getAmount().scale() > 2) {
            throw new IllegalArgumentException("Payment amount must be positive with at most two decimal places");
        }
        if (payment.getPaymentMethod() == null || payment.getPaymentMethod().isBlank()
                || payment.getPaymentMethod().trim().length() > 40) {
            throw new IllegalArgumentException("Payment method is required and must be at most 40 characters");
        }
        if (payment.getDescription() != null && payment.getDescription().length() > 300) {
            throw new IllegalArgumentException("Description must be at most 300 characters");
        }
        payment.setReceiptNumber(receipt);
        payment.setPaymentMethod(payment.getPaymentMethod().trim());
        payment.setDescription(payment.getDescription() == null ? null : payment.getDescription().trim());

        Long attendanceStudentId;
        LocalDate attendanceDate;
        try {
            attendanceStudentId = Long.valueOf(text(attendanceNode, "studentId"));
            attendanceDate = LocalDate.parse(text(attendanceNode, "date"));
        } catch (Exception ex) {
            throw new IllegalArgumentException("Attendance must contain a numeric studentId and valid YYYY-MM-DD date");
        }
        if (payment.getStudentId() == null || !payment.getStudentId().equals(attendanceStudentId)) {
            throw new IllegalArgumentException("Payment studentId must match attendance studentId");
        }
        if (!academicClient.existsStudent(attendanceStudentId)) {
            throw new IllegalArgumentException("Student not found");
        }
        if (!attendanceNode.path("billingDetails").isObject()) {
            throw new IllegalArgumentException("A valid daycare billingDetails object is required");
        }
        if (!attendanceNode.path("payments").isArray() || attendanceNode.path("payments").size() != 1) {
            throw new IllegalArgumentException("A daycare bill must contain exactly one payment for this receipt");
        }

        JsonNode billPayment = attendanceNode.path("payments").get(0);
        BigDecimal billAmount;
        try {
            billAmount = new BigDecimal(billPayment.path("amount").asText());
        } catch (Exception ex) {
            throw new IllegalArgumentException("Attendance payment amount is invalid");
        }
        if (payment.getAmount() == null || payment.getAmount().compareTo(BigDecimal.ZERO) <= 0
                || payment.getAmount().compareTo(billAmount) != 0) {
            throw new IllegalArgumentException("Payment amount must match the linked attendance receipt amount");
        }
        if (!("RCPT-" + receipt).equals(text(billPayment, "id"))) {
            throw new IllegalArgumentException("Attendance receipt id does not match payment receiptNumber");
        }
        if (!text(paymentNode, "paymentMethod").equals(text(billPayment, "method"))) {
            throw new IllegalArgumentException("Payment method must match the linked attendance receipt");
        }

        Optional<ServicePayment> existingPayment = payments.findByReceiptNumber(receipt);
        if (existingPayment.isPresent()) {
            DaycareAttendanceRecord existingAttendance = repository.findById(attendanceId)
                    .orElseThrow(() -> new IllegalStateException(
                            "Payment exists without its linked daycare bill; administrator review required"));
            verifyIdempotentRetry(existingPayment.get(), payment, existingAttendance, attendanceNode);
            return toJson(existingAttendance);
        }

        // Both writes participate in this service transaction. Any validation or
        // persistence failure rolls back the payment as well as the billing record.
        servicePaymentService.create(payment);
        return createOrReplace(attendanceId, attendanceNode);
    }

    private void verifyIdempotentRetry(
            ServicePayment existing,
            ServicePayment incoming,
            DaycareAttendanceRecord existingAttendance,
            JsonNode incomingAttendance) {
        boolean samePayment =
                "DAYCARE".equals(existing.getServiceType())
                && existing.getStudentId() != null
                && existing.getStudentId().equals(incoming.getStudentId())
                && existing.getAmount() != null
                && existing.getAmount().compareTo(incoming.getAmount()) == 0
                && existing.getPaymentMethod() != null
                && existing.getPaymentMethod().equals(incoming.getPaymentMethod().trim())
                && java.util.Objects.equals(existing.getPaymentDate(), incoming.getPaymentDate())
                && Optional.ofNullable(existing.getDescription())
                    .equals(Optional.ofNullable(incoming.getDescription()).map(String::trim));
        JsonNode storedAttendance = toJson(existingAttendance);
        if (!samePayment || !sameBillingPayload(storedAttendance, incomingAttendance)) {
            throw new IllegalArgumentException(
                    "This receiptNumber was already used for a different payment request");
        }
    }

    private boolean sameBillingPayload(JsonNode stored, JsonNode incoming) {
        // Retry timestamps are generated client-side and may differ after a lost response.
        // Compare all business fields while ignoring only those volatile timestamps.
        JsonNode storedCopy = stored.deepCopy();
        JsonNode incomingCopy = incoming.deepCopy();
        if (storedCopy.isObject()) ((com.fasterxml.jackson.databind.node.ObjectNode) storedCopy).remove("billedAt");
        if (incomingCopy.isObject()) ((com.fasterxml.jackson.databind.node.ObjectNode) incomingCopy).remove("billedAt");
        if (storedCopy.path("payments").isArray() && storedCopy.path("payments").size() > 0
                && storedCopy.path("payments").get(0).isObject()) {
            ((com.fasterxml.jackson.databind.node.ObjectNode) storedCopy.path("payments").get(0))
                    .remove("paidAt");
        }
        if (incomingCopy.path("payments").isArray() && incomingCopy.path("payments").size() > 0
                && incomingCopy.path("payments").get(0).isObject()) {
            ((com.fasterxml.jackson.databind.node.ObjectNode) incomingCopy.path("payments").get(0))
                    .remove("paidAt");
        }
        return storedCopy.equals(incomingCopy);
    }

    private void createPayment(ServicePayment payment) {
        // Delegate validation to the existing service while joining this transaction.
        servicePaymentService.create(payment);
    }

    public void delete(String id) {
        if (!repository.existsById(id)) throw new IllegalArgumentException("Daycare attendance record not found");
        repository.deleteById(id);
    }

    private String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() ? "" : value.asText("");
    }

    private JsonNode toJson(DaycareAttendanceRecord record) {
        try {
            return mapper.readTree(record.getPayload());
        } catch (Exception ex) {
            throw new IllegalStateException("Stored daycare attendance payload is invalid", ex);
        }
    }
}
