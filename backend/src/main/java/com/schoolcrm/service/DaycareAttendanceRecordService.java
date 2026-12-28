package com.schoolcrm.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.schoolcrm.entity.DaycareAttendanceRecord;
import com.schoolcrm.entity.ServicePayment;
import com.schoolcrm.repository.ServicePaymentRepository;
import com.schoolcrm.repository.DaycareAttendanceRecordRepository;
import com.schoolcrm.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class DaycareAttendanceRecordService {
    private final DaycareAttendanceRecordRepository repository;
    private final StudentRepository students;
    private final ObjectMapper mapper;
    private final ServicePaymentRepository payments;
    private final ServicePaymentService servicePaymentService;

    public DaycareAttendanceRecordService(
            DaycareAttendanceRecordRepository repository,
            StudentRepository students,
            ObjectMapper mapper,
            ServicePaymentRepository payments,
            ServicePaymentService servicePaymentService) {
        this.repository = repository;
        this.students = students;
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
        if (!students.existsById(studentId)) {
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
     * Persists the payment and its linked billing record in one database transaction.
     * The receipt number is the idempotency key so a client retry cannot double-charge.
     */
    public JsonNode createPaymentAndBilling(JsonNode request) {
        if (request == null || !request.isObject()
                || !request.path("payment").isObject()
                || !request.path("attendance").isObject()) {
            throw new IllegalArgumentException("Payment and attendance objects are required");
        }
        JsonNode paymentNode = request.path("payment");
        String receipt = text(paymentNode, "receiptNumber");
        if (receipt.isBlank() || receipt.length() > 80) {
            throw new IllegalArgumentException("A valid receiptNumber is required");
        }
        String attendanceId = text(request.path("attendance"), "id");
        if (!receipt.equals(attendanceId)) {
            throw new IllegalArgumentException("Receipt number must match attendance record id");
        }

        // If a previous request committed but its response was lost, return the committed record.
        if (payments.existsByReceiptNumber(receipt)) {
            return repository.findById(attendanceId)
                    .map(this::toJson)
                    .orElseThrow(() -> new IllegalStateException(
                            "Payment exists without its linked daycare bill; administrator review required"));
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
        createPayment(payment);
        return createOrReplace(attendanceId, request.path("attendance"));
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
