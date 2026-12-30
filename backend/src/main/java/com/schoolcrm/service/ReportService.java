
package com.schoolcrm.service;

import com.schoolcrm.entity.Attendance;
import com.schoolcrm.entity.Expense;
import com.schoolcrm.entity.Fee;
import com.schoolcrm.entity.FeePaymentReceipt;
import com.schoolcrm.entity.Salary;
import com.schoolcrm.entity.Student;
import com.schoolcrm.entity.Enquiry;

import com.schoolcrm.repository.AttendanceRepository;
import com.schoolcrm.repository.ExpenseRepository;
import com.schoolcrm.repository.FeePaymentReceiptRepository;
import com.schoolcrm.repository.FeeRepository;
import com.schoolcrm.repository.SalaryRepository;
import com.schoolcrm.repository.StudentRepository;
import com.schoolcrm.repository.EnquiryRepository;
import com.schoolcrm.repository.EnquiryFollowUpHistoryRepository;
import com.schoolcrm.repository.ServicePaymentRepository;
import com.schoolcrm.entity.EnquiryFollowUpHistory;
import com.schoolcrm.entity.ServicePayment;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final BigDecimal ZERO = BigDecimal.ZERO;

    private final AttendanceRepository attendanceRepository;
    private final FeeRepository feeRepository;
    private final FeePaymentReceiptRepository feePaymentReceiptRepository;
    private final ExpenseRepository expenseRepository;
    private final SalaryRepository salaryRepository;
    private final StudentRepository studentRepository;
    private final EnquiryRepository enquiryRepository;
    private final EnquiryFollowUpHistoryRepository followUpHistoryRepository;
    private final ServicePaymentRepository servicePaymentRepository;

    public ReportService(
            AttendanceRepository attendanceRepository,
            FeeRepository feeRepository,
            FeePaymentReceiptRepository feePaymentReceiptRepository,
            ExpenseRepository expenseRepository,
            SalaryRepository salaryRepository,
            StudentRepository studentRepository,
            EnquiryRepository enquiryRepository,
            EnquiryFollowUpHistoryRepository followUpHistoryRepository,
            ServicePaymentRepository servicePaymentRepository
    ) {
        this.attendanceRepository = attendanceRepository;
        this.feeRepository = feeRepository;
        this.feePaymentReceiptRepository = feePaymentReceiptRepository;
        this.expenseRepository = expenseRepository;
        this.salaryRepository = salaryRepository;
        this.studentRepository = studentRepository;
        this.enquiryRepository = enquiryRepository;
        this.followUpHistoryRepository = followUpHistoryRepository;
        this.servicePaymentRepository = servicePaymentRepository;
    }

    // --------------------------------------------------
    // ATTENDANCE REPORT
    // --------------------------------------------------

    public Map<String, Object> getAttendanceReport(LocalDate date) {

        if (date == null) {
            throw new IllegalArgumentException("Date is required");
        }

        List<Attendance> records =
                attendanceRepository.findByAttendanceDate(date);

        Map<String, Long> statusCounts = records.stream()
                .filter(a -> a.getStatus() != null)
                .collect(Collectors.groupingBy(
                        a -> a.getStatus()
                                .trim()
                                .toUpperCase(Locale.ROOT),
                        LinkedHashMap::new,
                        Collectors.counting()
                ));

        Map<String, Object> report = new LinkedHashMap<>();

        report.put("date", date);
        report.put("totalRecords", records.size());
        report.put("statusCounts", statusCounts);
        report.put("attendance", records);

        return report;
    }

    // --------------------------------------------------
    // ATTENDANCE SUMMARY
    // --------------------------------------------------

    public Map<String, Object> getAttendanceSummary(
            LocalDate startDate,
            LocalDate endDate
    ) {

        validateDates(startDate, endDate);

        // One database query for the complete date range.
        List<Attendance> records =
                attendanceRepository.findByAttendanceDateBetween(
                        startDate,
                        endDate
                );

        Map<String, Long> statusCounts = new LinkedHashMap<>();

        for (Attendance record : records) {

            String status =
                    record.getStatus() == null
                            || record.getStatus().isBlank()
                            ? "UNKNOWN"
                            : record.getStatus()
                                    .trim()
                                    .toUpperCase(Locale.ROOT);

            statusCounts.merge(status, 1L, Long::sum);
        }

        Map<String, Object> report = new LinkedHashMap<>();

        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("totalRecords", records.size());
        report.put("statusCounts", statusCounts);

        return report;
    }

    // --------------------------------------------------
    // FEE COLLECTION REPORT
    // --------------------------------------------------

    public Map<String, Object> getFeeCollectionReport(
            LocalDate startDate,
            LocalDate endDate
    ) {
        validateDates(startDate, endDate);

        List<FeePaymentReceipt> receipts =
                feePaymentReceiptRepository
                        .findByPaymentDateGreaterThanEqualAndPaymentDateLessThanOrderByPaymentDateDesc(
                                startDate.atStartOfDay(),
                                endDate.plusDays(1).atStartOfDay()
                        );

        BigDecimal totalCollection = receipts.stream()
                .map(FeePaymentReceipt::getAmount)
                .filter(Objects::nonNull)
                .reduce(ZERO, BigDecimal::add);

        List<Map<String, Object>> paymentRows = receipts.stream().map(receipt -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", receipt.getId());
            row.put("feeId", receipt.getFeeId());
            row.put("feeStructureId", receipt.getFeeId());
            row.put("studentId", receipt.getStudentId());
            row.put("amount", receipt.getAmount());
            row.put("paymentDate", receipt.getPaymentDate());
            row.put("paymentMethod", receipt.getPaymentMethod());
            row.put("receiptNumber", receipt.getReceiptNumber());
            row.put("transactionReference", receipt.getReceiptNumber());
            row.put("notes", receipt.getNotes());
            return row;
        }).toList();

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("paymentCount", receipts.size());
        report.put("totalCollection", totalCollection);
        report.put("payments", paymentRows);
        return report;
    }

    // --------------------------------------------------
    // EXPENSE REPORT
    // --------------------------------------------------

    public Map<String, Object> getExpenseReport(
            LocalDate startDate,
            LocalDate endDate
    ) {

        validateDates(startDate, endDate);

        List<Expense> expenses =
                expenseRepository.findByExpenseDateBetween(
                        startDate,
                        endDate
                );

        BigDecimal totalExpenses = expenses.stream()
                .map(Expense::getAmount)
                .filter(Objects::nonNull)
                .reduce(ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();

        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("expenseCount", expenses.size());
        report.put("totalExpenses", totalExpenses);
        report.put("expenses", expenses);

        return report;
    }

    // --------------------------------------------------
    // EXPENSE BREAKDOWN
    // --------------------------------------------------

    public Map<String, Object> getExpenseBreakdown(
            LocalDate startDate,
            LocalDate endDate
    ) {

        validateDates(startDate, endDate);

        List<Expense> expenses =
                expenseRepository.findByExpenseDateBetween(
                        startDate,
                        endDate
                );

        Map<String, BigDecimal> categories =
                expenses.stream()
                        .collect(Collectors.groupingBy(
                                expense ->
                                        expense.getCategory() == null
                                                || expense.getCategory().isBlank()
                                                ? "UNCATEGORIZED"
                                                : expense.getCategory().trim(),

                                LinkedHashMap::new,

                                Collectors.reducing(
                                        ZERO,
                                        expense ->
                                                expense.getAmount() == null
                                                        ? ZERO
                                                        : expense.getAmount(),
                                        BigDecimal::add
                                )
                        ));

        BigDecimal totalExpenses = categories.values()
                .stream()
                .reduce(ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();

        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("totalExpenses", totalExpenses);
        report.put("categoryBreakdown", categories);

        return report;
    }

    // --------------------------------------------------
    // SALARY REPORT
    // --------------------------------------------------

    public Map<String, Object> getSalaryReport(
            Integer year,
            Integer month
    ) {

        if (year == null
                || year < 2000
                || year > 2200
                || month == null
                || month < 1
                || month > 12) {

            throw new IllegalArgumentException(
                    "Valid year and month are required"
            );
        }

        // Salary records use YYYY-MM format.
        String salaryMonth = String.format(
                Locale.ROOT,
                "%04d-%02d",
                year,
                month
        );

        List<Salary> salaries =
                salaryRepository.findByYearAndMonth(
                        year,
                        salaryMonth
                );

        BigDecimal totalNetSalary = salaries.stream()
                .map(Salary::getNetSalary)
                .filter(Objects::nonNull)
                .reduce(ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();

        report.put("year", year);
        report.put("month", month);
        report.put("staffSalaryRecords", salaries.size());
        report.put("totalNetSalary", totalNetSalary);
        report.put("salaries", salaries);

        return report;
    }

    // --------------------------------------------------
    // PENDING FEES REPORT
    // --------------------------------------------------

    public Map<String, Object> getPendingFeesReport() {

        // Database filters pending fees instead of loading every fee.
        List<Fee> pendingFees =
                feeRepository.findPendingFees();

        BigDecimal totalPending = pendingFees.stream()
                .map(this::calculateBalance)
                .reduce(ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();

        report.put("pendingFeeCount", pendingFees.size());
        report.put("totalPendingAmount", totalPending);
        report.put("fees", pendingFees);

        return report;
    }

    // --------------------------------------------------
    // FINANCIAL SUMMARY
    // --------------------------------------------------

    public Map<String, Object> getSummary(
            LocalDate startDate,
            LocalDate endDate
    ) {
        validateDates(startDate, endDate);

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.plusDays(1).atStartOfDay();

        BigDecimal schoolFeeIncome = feePaymentReceiptRepository.getTotalCollection(start, end);
        schoolFeeIncome = schoolFeeIncome == null ? ZERO : schoolFeeIncome;

        List<ServicePayment> servicePayments =
                servicePaymentRepository.findByPaymentDateGreaterThanEqualAndPaymentDateLessThan(
                        start, end);

        BigDecimal daycareIncome = ZERO;
        BigDecimal extraCurricularGross = ZERO;
        BigDecimal extraCurricularSchoolShare = ZERO;
        BigDecimal extraCurricularProviderShare = ZERO;

        for (ServicePayment payment : servicePayments) {
            BigDecimal amount = payment.getAmount() == null ? ZERO : payment.getAmount();
            String type = payment.getServiceType() == null
                    ? "" : payment.getServiceType().trim().toUpperCase(Locale.ROOT);

            if ("DAYCARE".equals(type)) {
                daycareIncome = daycareIncome.add(amount);
            } else if ("EXTRA_CURRICULAR".equals(type)) {
                BigDecimal schoolPercent = payment.getSchoolSharePercent() == null
                        ? ZERO : payment.getSchoolSharePercent();
                BigDecimal schoolShare = amount.multiply(schoolPercent)
                        .divide(new BigDecimal("100"), 2, java.math.RoundingMode.HALF_UP);
                extraCurricularGross = extraCurricularGross.add(amount);
                extraCurricularSchoolShare = extraCurricularSchoolShare.add(schoolShare);
                extraCurricularProviderShare = extraCurricularProviderShare.add(amount.subtract(schoolShare));
            }
        }

        BigDecimal income = schoolFeeIncome
                .add(daycareIncome)
                .add(extraCurricularSchoolShare);

        BigDecimal expenses = expenseRepository.getTotalExpense(
                startDate, endDate.plusDays(1));
        expenses = expenses == null ? ZERO : expenses;

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("schoolFeeIncome", schoolFeeIncome);
        report.put("daycareIncome", daycareIncome);
        report.put("extraCurricularGross", extraCurricularGross);
        report.put("extraCurricularSchoolShare", extraCurricularSchoolShare);
        report.put("extraCurricularProviderShare", extraCurricularProviderShare);
        report.put("income", income);
        report.put("expenses", expenses);
        report.put("netIncome", income.subtract(expenses));
        return report;
    }

    // --------------------------------------------------
    // ADMISSION REPORT
    // --------------------------------------------------

    public Map<String, Object> getAdmissionsReport(
            LocalDate startDate, LocalDate endDate
    ) {
        validateDates(startDate, endDate);
        List<Student> students = studentRepository
                .findByJoiningDateBetweenOrderByJoiningDateDesc(startDate, endDate);

        Map<String, Long> classCounts = students.stream()
                .collect(Collectors.groupingBy(
                        student -> student.getClassName() == null || student.getClassName().isBlank()
                                ? "UNASSIGNED" : student.getClassName().trim(),
                        LinkedHashMap::new, Collectors.counting()));
        Map<String, Long> statusCounts = students.stream()
                .collect(Collectors.groupingBy(
                        student -> student.getStatus() == null || student.getStatus().isBlank()
                                ? "UNKNOWN" : student.getStatus().trim().toUpperCase(Locale.ROOT),
                        LinkedHashMap::new, Collectors.counting()));

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("admissionCount", students.size());
        report.put("classCounts", classCounts);
        report.put("statusCounts", statusCounts);
        // Return a minimal allow-listed projection; never serialize the full Student entity.
        List<Map<String, Object>> admissionRows = students.stream().map(student -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", student.getId());
            row.put("studentName", student.getStudentName());
            row.put("admissionNumber", student.getAdmissionNumber());
            row.put("className", student.getClassName());
            row.put("joiningDate", student.getJoiningDate());
            row.put("status", student.getStatus());
            return row;
        }).toList();
        report.put("students", admissionRows);
        return report;
    }

    // --------------------------------------------------
    // ENQUIRY SOURCE REPORT
    // --------------------------------------------------

    public Map<String, Object> getEnquirySourceReport(
            LocalDate startDate, LocalDate endDate
    ) {
        List<Enquiry> enquiries = getEnquiriesForRange(startDate, endDate);
        Map<String, Long> sourceCounts = enquiries.stream()
                .collect(Collectors.groupingBy(
                        enquiry -> enquiry.getSource() == null || enquiry.getSource().isBlank()
                                ? "UNSPECIFIED" : enquiry.getSource().trim(),
                        LinkedHashMap::new, Collectors.counting()));

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("enquiryCount", enquiries.size());
        report.put("sourceCounts", sourceCounts);
        return report;
    }

    // --------------------------------------------------
    // ENQUIRY STAGE / ADMISSION PIPELINE REPORT
    // --------------------------------------------------

    public Map<String, Object> getEnquiryStageReport(
            LocalDate startDate, LocalDate endDate
    ) {
        List<Enquiry> enquiries = getEnquiriesForRange(startDate, endDate);
        Map<String, Long> stageCounts = enquiries.stream()
                .collect(Collectors.groupingBy(
                        enquiry -> enquiry.getStage() == null || enquiry.getStage().isBlank()
                                ? "UNSPECIFIED" : enquiry.getStage().trim(),
                        LinkedHashMap::new, Collectors.counting()));

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("enquiryCount", enquiries.size());
        report.put("stageCounts", stageCounts);
        return report;
    }

    // --------------------------------------------------
    // FOLLOW-UP QUEUE REPORT (CURRENT STATE, NOT AUDIT HISTORY)
    // --------------------------------------------------

    public Map<String, Object> getFollowUpReport(
            LocalDate startDate, LocalDate endDate
    ) {
        validateDates(startDate, endDate);
        List<Enquiry> followUps = enquiryRepository
                .findByNextFollowUpDateBetweenAndFollowUpDoneFalseOrderByNextFollowUpDateAsc(
                        startDate, endDate);

        List<EnquiryFollowUpHistory> history = followUpHistoryRepository
                .findByEventAtGreaterThanEqualAndEventAtLessThanOrderByEventAtDesc(
                        startDate.atStartOfDay(), endDate.plusDays(1).atStartOfDay());

        List<Map<String, Object>> followUpRows = followUps.stream().map(enquiry -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", enquiry.getId());
            row.put("child", enquiry.getChildName());
            row.put("parent", enquiry.getParentName());
            row.put("phone", enquiry.getPhone());
            row.put("stage", enquiry.getStage());
            row.put("nextFollowUp", enquiry.getNextFollowUpDate());
            row.put("followUpDone", enquiry.isFollowUpDone());
            return row;
        }).toList();

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("pendingFollowUpCount", followUps.size());
        report.put("followUps", followUpRows);
        report.put("historyCount", history.size());
        List<Map<String, Object>> historyRows = history.stream().map(event -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", event.getId());
            row.put("eventType", event.getEventType());
            row.put("eventAt", event.getEventAt());
            row.put("scheduledDate", event.getScheduledDate());
            row.put("childName", event.getChildName());
            row.put("parentName", event.getParentName());
            row.put("stage", event.getStage());
            return row;
        }).toList();
        report.put("history", historyRows);
        return report;
    }

    public Map<String, Object> getServicePaymentReport(
            String serviceType, LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        if (serviceType == null || !(serviceType.equalsIgnoreCase("DAYCARE")
                || serviceType.equalsIgnoreCase("EXTRA_CURRICULAR"))) {
            throw new IllegalArgumentException("serviceType must be DAYCARE or EXTRA_CURRICULAR");
        }
        String normalizedType = serviceType.toUpperCase(Locale.ROOT);
        List<ServicePayment> payments = servicePaymentRepository
                .findByServiceTypeAndPaymentDateGreaterThanEqualAndPaymentDateLessThanOrderByPaymentDateDesc(
                        normalizedType, startDate.atStartOfDay(), endDate.plusDays(1).atStartOfDay());
        BigDecimal total = payments.stream().map(ServicePayment::getAmount)
                .filter(Objects::nonNull).reduce(ZERO, BigDecimal::add);
        BigDecimal schoolShareTotal = ZERO;
        BigDecimal providerShareTotal = ZERO;
        List<Map<String, Object>> paymentRows = new java.util.ArrayList<>();
        for (ServicePayment payment : payments) {
            BigDecimal schoolShare = ZERO;
            BigDecimal providerShare = ZERO;
            if ("EXTRA_CURRICULAR".equals(normalizedType)) {
                BigDecimal schoolPercent = payment.getSchoolSharePercent() == null
                        ? ZERO : payment.getSchoolSharePercent();
                schoolShare = payment.getAmount().multiply(schoolPercent)
                        .divide(new BigDecimal("100"), 2, java.math.RoundingMode.HALF_UP);
                providerShare = payment.getAmount().subtract(schoolShare);
                schoolShareTotal = schoolShareTotal.add(schoolShare);
                providerShareTotal = providerShareTotal.add(providerShare);
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", payment.getId());
            row.put("studentId", payment.getStudentId());
            row.put("amount", payment.getAmount());
            row.put("paymentDate", payment.getPaymentDate());
            row.put("paymentMethod", payment.getPaymentMethod());
            row.put("receiptNumber", payment.getReceiptNumber());
            row.put("description", payment.getDescription());
            row.put("schoolSharePercent", payment.getSchoolSharePercent());
            row.put("providerSharePercent", payment.getProviderSharePercent());
            row.put("schoolShareAmount", schoolShare);
            row.put("providerShareAmount", providerShare);
            paymentRows.add(row);
        }
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("serviceType", normalizedType);
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("paymentCount", payments.size());
        report.put("totalCollection", total);
        report.put("schoolShareTotal", schoolShareTotal);
        report.put("providerShareTotal", providerShareTotal);
        report.put("payments", paymentRows);
        return report;
    }

    private List<Enquiry> getEnquiriesForRange(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return enquiryRepository.findByEnquiryDateBetweenOrderByEnquiryDateDesc(
                startDate, endDate);
    }

    // --------------------------------------------------
    // HELPER METHODS
    // --------------------------------------------------

    private BigDecimal calculateBalance(Fee fee) {

        BigDecimal total =
                fee.getTotalAmount() == null
                        ? ZERO
                        : fee.getTotalAmount();

        BigDecimal discount =
                fee.getDiscount() == null
                        ? ZERO
                        : fee.getDiscount();

        BigDecimal paid =
                fee.getPaidAmount() == null
                        ? ZERO
                        : fee.getPaidAmount();

        BigDecimal balance =
                total.subtract(discount).subtract(paid);

        return balance.compareTo(ZERO) > 0
                ? balance
                : ZERO;
    }

    private void validateDates(
            LocalDate startDate,
            LocalDate endDate
    ) {

        if (startDate == null
                || endDate == null
                || startDate.isAfter(endDate)) {

            throw new IllegalArgumentException(
                    "Valid start and end dates are required"
            );
        }
    }
}
