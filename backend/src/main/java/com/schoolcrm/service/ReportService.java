
package com.schoolcrm.service;

import com.schoolcrm.entity.Attendance;
import com.schoolcrm.entity.Expense;
import com.schoolcrm.entity.Fee;
import com.schoolcrm.entity.FeePayment;
import com.schoolcrm.entity.Salary;

import com.schoolcrm.repository.AttendanceRepository;
import com.schoolcrm.repository.EnquiryRepository;
import com.schoolcrm.repository.ExpenseRepository;
import com.schoolcrm.repository.FeePaymentRepository;
import com.schoolcrm.repository.FeeRepository;
import com.schoolcrm.repository.SalaryRepository;
import com.schoolcrm.repository.StudentRepository;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {

    private final AttendanceRepository attendanceRepository;
    private final FeeRepository feeRepository;
    private final FeePaymentRepository feePaymentRepository;
    private final ExpenseRepository expenseRepository;
    private final SalaryRepository salaryRepository;
    private final StudentRepository studentRepository;
    private final EnquiryRepository enquiryRepository;

    private static final List<String> CLASSES = List.of("Playgroup", "Pre-KG", "LKG", "UKG", "Daycare");
    private static final List<String> SOURCES = List.of("Walk-in", "Phone", "Website", "Referral", "Social Media");
    private static final List<String> STAGES = List.of("New", "Contacted", "Campus Visit", "Application", "Admission", "Lost");

    public ReportService(
            AttendanceRepository attendanceRepository,
            FeeRepository feeRepository,
            FeePaymentRepository feePaymentRepository,
            ExpenseRepository expenseRepository,
            SalaryRepository salaryRepository,
            StudentRepository studentRepository,
            EnquiryRepository enquiryRepository) {

        this.attendanceRepository = attendanceRepository;
        this.feeRepository = feeRepository;
        this.feePaymentRepository = feePaymentRepository;
        this.expenseRepository = expenseRepository;
        this.salaryRepository = salaryRepository;
        this.studentRepository = studentRepository;
        this.enquiryRepository = enquiryRepository;
    }

    public Map<String, Object> getAttendanceReport(LocalDate date) {
        if (date == null) {
            throw new IllegalArgumentException("Date is required");
        }

        List<Attendance> records =
                attendanceRepository.findByAttendanceDate(date);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("date", date);
        report.put("totalRecords", records.size());
        report.put("attendance", records);

        return report;
    }

    public Map<String, Object> getFeeCollectionReport(
            LocalDate startDate,
            LocalDate endDate) {

        validateDates(startDate, endDate);

        List<FeePayment> payments = feePaymentRepository.findAll()
                .stream()
                .filter(p -> p.getPaymentDate() != null)
                .filter(p -> {
                    LocalDate paymentDate =
                            p.getPaymentDate().toLocalDate();

                    return !paymentDate.isBefore(startDate)
                            && !paymentDate.isAfter(endDate);
                })
                .toList();

        BigDecimal total = payments.stream()
                .map(FeePayment::getAmount)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("paymentCount", payments.size());
        report.put("totalCollection", total);
        report.put("payments", payments);

        return report;
    }

    public Map<String, Object> getExpenseReport(
            LocalDate startDate,
            LocalDate endDate) {

        validateDates(startDate, endDate);

        List<Expense> expenses =
                expenseRepository.findByExpenseDateBetween(
                        startDate, endDate);

        BigDecimal total = expenses.stream()
                .map(Expense::getAmount)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("expenseCount", expenses.size());
        report.put("totalExpenses", total);
        report.put("expenses", expenses);

        return report;
    }

    public Map<String, Object> getSalaryReport(
            Integer year,
            Integer month) {

        if (year == null || year < 2000 || year > 2200
                || month == null || month < 1 || month > 12) {
            throw new IllegalArgumentException(
                    "Valid year and month are required");
        }

        // Salary entity stores month as String.
        List<Salary> salaries =
                salaryRepository.findByYearAndMonth(
                        year, String.valueOf(month));

        BigDecimal totalNetSalary = salaries.stream()
                .map(Salary::getNetSalary)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("year", year);
        report.put("month", month);
        report.put("staffSalaryRecords", salaries.size());
        report.put("totalNetSalary", totalNetSalary);
        report.put("salaries", salaries);

        return report;
    }

    public Map<String, Object> getPendingFeesReport() {
        List<Fee> pendingFees = feeRepository.findAll()
                .stream()
                .filter(fee -> calculateBalance(fee)
                        .compareTo(BigDecimal.ZERO) > 0)
                .toList();

        BigDecimal totalPending = pendingFees.stream()
                .map(this::calculateBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("pendingFeeCount", pendingFees.size());
        report.put("totalPendingAmount", totalPending);
        report.put("fees", pendingFees);

        return report;
    }

    public Map<String, Object> getAggregateReport(
            LocalDate startDate,
            LocalDate endDate,
            Integer year,
            Integer month,
            String dateStr,
            String mode) {

        LocalDate today = LocalDate.now();

        // Determine date range
        if (startDate == null || endDate == null) {
            if (dateStr != null && !dateStr.isBlank()) {
                LocalDate parsed = LocalDate.parse(dateStr);
                startDate = parsed;
                endDate = parsed;
            } else if (year != null && month != null) {
                YearMonth ym = YearMonth.of(year, month);
                startDate = ym.atDay(1);
                endDate = ym.atEndOfMonth();
            } else if (year != null) {
                startDate = LocalDate.of(year, 1, 1);
                endDate = LocalDate.of(year, 12, 31);
            } else {
                YearMonth ym = YearMonth.now();
                startDate = ym.atDay(1);
                endDate = ym.atEndOfMonth();
            }
        }

        final LocalDate rangeStart = startDate;
        final LocalDate rangeEnd = endDate;

        // 1. Expenses
        List<Expense> expenses = expenseRepository.findAll().stream()
                .filter(e -> e.getExpenseDate() != null)
                .filter(e -> !e.getExpenseDate().isBefore(rangeStart) && !e.getExpenseDate().isAfter(rangeEnd))
                .toList();

        BigDecimal expenseTotal = expenses.stream()
                .map(Expense::getAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> categorySums = new HashMap<>();
        for (Expense exp : expenses) {
            String cat = exp.getCategory() != null ? exp.getCategory() : "Other";
            categorySums.put(cat, categorySums.getOrDefault(cat, BigDecimal.ZERO).add(exp.getAmount() != null ? exp.getAmount() : BigDecimal.ZERO));
        }

        List<List<Object>> expenseCategories = categorySums.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .map(entry -> List.<Object>of(entry.getKey(), entry.getValue()))
                .toList();

        // 2. Students joined in period
        List<com.schoolcrm.entity.Student> allStudents = studentRepository.findAll();
        List<com.schoolcrm.entity.Student> joinedStudents = allStudents.stream()
                .filter(s -> s.getJoiningDate() != null)
                .filter(s -> !s.getJoiningDate().isBefore(rangeStart) && !s.getJoiningDate().isAfter(rangeEnd))
                .toList();

        Map<String, Long> classCounts = joinedStudents.stream()
                .filter(s -> s.getClassName() != null)
                .collect(Collectors.groupingBy(com.schoolcrm.entity.Student::getClassName, Collectors.counting()));

        List<List<Object>> studentsByClass = CLASSES.stream()
                .map(cls -> List.<Object>of(cls, classCounts.getOrDefault(cls, 0L)))
                .toList();

        // 3. Enquiries in period
        List<com.schoolcrm.entity.Enquiry> allEnquiries = enquiryRepository.findAll();
        List<com.schoolcrm.entity.Enquiry> periodEnquiries = allEnquiries.stream()
                .filter(e -> e.getEnquiryDate() != null)
                .filter(e -> !e.getEnquiryDate().isBefore(rangeStart) && !e.getEnquiryDate().isAfter(rangeEnd))
                .toList();

        Map<String, Long> sourceCounts = periodEnquiries.stream()
                .filter(e -> e.getSource() != null)
                .collect(Collectors.groupingBy(com.schoolcrm.entity.Enquiry::getSource, Collectors.counting()));

        List<List<Object>> enquiriesBySource = SOURCES.stream()
                .map(src -> List.<Object>of(src, sourceCounts.getOrDefault(src, 0L)))
                .toList();

        Map<String, Long> stageCounts = periodEnquiries.stream()
                .filter(e -> e.getStage() != null)
                .collect(Collectors.groupingBy(com.schoolcrm.entity.Enquiry::getStage, Collectors.counting()));

        List<List<Object>> enquiriesByStage = STAGES.stream()
                .map(stg -> List.<Object>of(stg, stageCounts.getOrDefault(stg, 0L)))
                .toList();

        // 4. Admissions in period
        List<com.schoolcrm.entity.Enquiry> admissions = allEnquiries.stream()
                .filter(e -> "Admission".equalsIgnoreCase(e.getStage()))
                .filter(e -> {
                    LocalDate admDate = e.getAdmissionDate() != null ? e.getAdmissionDate() : e.getEnquiryDate();
                    return admDate != null && !admDate.isBefore(rangeStart) && !admDate.isAfter(rangeEnd);
                })
                .toList();

        // 5. Follow-ups in period
        List<com.schoolcrm.entity.Enquiry> followUps = allEnquiries.stream()
                .filter(e -> e.getNextFollowUpDate() != null)
                .filter(e -> !e.getNextFollowUpDate().isBefore(rangeStart) && !e.getNextFollowUpDate().isAfter(rangeEnd))
                .toList();

        long followUpDue = followUps.stream()
                .filter(e -> !Boolean.TRUE.equals(e.getFollowUpDone()) && !e.getNextFollowUpDate().isBefore(today))
                .count();

        long followUpOverdue = followUps.stream()
                .filter(e -> !Boolean.TRUE.equals(e.getFollowUpDone()) && e.getNextFollowUpDate().isBefore(today))
                .count();

        long followUpCompleted = followUps.stream()
                .filter(e -> Boolean.TRUE.equals(e.getFollowUpDone()))
                .count();

        // 6. Daycare & Extra-curricular collections
        List<FeePayment> periodPayments = feePaymentRepository.findAll().stream()
                .filter(p -> p.getPaymentDate() != null)
                .filter(p -> {
                    LocalDate d = p.getPaymentDate().toLocalDate();
                    return !d.isBefore(rangeStart) && !d.isAfter(rangeEnd);
                })
                .toList();

        BigDecimal feeIncome = periodPayments.stream()
                .map(FeePayment::getAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Fee> allFees = feeRepository.findAll();
        BigDecimal daycareTotal = allFees.stream()
                .filter(f -> f.getFeeType() != null && f.getFeeType().toLowerCase().contains("daycare"))
                .map(f -> f.getPaidAmount() != null ? f.getPaidAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal activityTotal = allFees.stream()
                .filter(f -> f.getFeeType() != null && (f.getFeeType().toLowerCase().contains("activit") || f.getFeeType().toLowerCase().contains("extra")))
                .map(f -> f.getPaidAmount() != null ? f.getPaidAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("range", Map.of("start", rangeStart.toString(), "end", rangeEnd.toString()));
        result.put("expenses", expenses);
        result.put("students", joinedStudents);
        result.put("enquiries", periodEnquiries);
        result.put("admissions", admissions);
        result.put("followUps", followUps);
        result.put("expenseTotal", expenseTotal);
        result.put("expenseCategories", expenseCategories);
        result.put("studentsByClass", studentsByClass);
        result.put("enquiriesBySource", enquiriesBySource);
        result.put("enquiriesByStage", enquiriesByStage);
        result.put("followUpDue", followUpDue);
        result.put("followUpOverdue", followUpOverdue);
        result.put("followUpCompleted", followUpCompleted);
        result.put("daycareTotal", daycareTotal);
        result.put("activityTotal", "day".equalsIgnoreCase(mode) ? null : activityTotal);
        result.put("feeIncome", feeIncome);
        result.put("netIncome", feeIncome.subtract(expenseTotal));

        return result;
    }

    private BigDecimal calculateBalance(Fee fee) {
        BigDecimal total = fee.getTotalAmount() == null
                ? BigDecimal.ZERO : fee.getTotalAmount();

        BigDecimal discount = fee.getDiscount() == null
                ? BigDecimal.ZERO : fee.getDiscount();

        BigDecimal paid = fee.getPaidAmount() == null
                ? BigDecimal.ZERO : fee.getPaidAmount();

        BigDecimal balance = total.subtract(discount).subtract(paid);

        return balance.compareTo(BigDecimal.ZERO) > 0
                ? balance : BigDecimal.ZERO;
    }

    private void validateDates(
            LocalDate startDate,
            LocalDate endDate) {

        if (startDate == null || endDate == null
                || startDate.isAfter(endDate)) {
            throw new IllegalArgumentException(
                    "Valid start and end dates are required");
        }
    }
}
