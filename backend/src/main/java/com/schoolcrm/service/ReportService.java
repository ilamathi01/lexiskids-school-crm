package com.schoolcrm.service;

import com.schoolcrm.entity.Attendance;
import com.schoolcrm.entity.Expense;
import com.schoolcrm.entity.Fee;
import com.schoolcrm.entity.FeePayment;
import com.schoolcrm.entity.Salary;
import com.schoolcrm.repository.AttendanceRepository;
import com.schoolcrm.repository.ExpenseRepository;
import com.schoolcrm.repository.FeePaymentRepository;
import com.schoolcrm.repository.FeeRepository;
import com.schoolcrm.repository.SalaryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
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
    private final FeePaymentRepository feePaymentRepository;
    private final ExpenseRepository expenseRepository;
    private final SalaryRepository salaryRepository;

    public ReportService(AttendanceRepository attendanceRepository,
                        FeeRepository feeRepository,
                        FeePaymentRepository feePaymentRepository,
                        ExpenseRepository expenseRepository,
                        SalaryRepository salaryRepository) {
        this.attendanceRepository = attendanceRepository;
        this.feeRepository = feeRepository;
        this.feePaymentRepository = feePaymentRepository;
        this.expenseRepository = expenseRepository;
        this.salaryRepository = salaryRepository;
    }

    public Map<String, Object> getAttendanceReport(LocalDate date) {
        if (date == null) throw new IllegalArgumentException("Date is required");

        List<Attendance> records = attendanceRepository.findByAttendanceDate(date);
        Map<String, Long> statusCounts = records.stream()
                .filter(a -> a.getStatus() != null)
                .collect(Collectors.groupingBy(
                        a -> a.getStatus().trim().toUpperCase(Locale.ROOT),
                        Collectors.counting()));

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("date", date);
        report.put("totalRecords", records.size());
        report.put("statusCounts", statusCounts);
        report.put("attendance", records);
        return report;
    }

    public Map<String, Object> getAttendanceSummary(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        // AttendanceRepository currently exposes date-specific lookup only.
        // Fetch one day at a time to keep the query bounded to the requested period.
        Map<String, Long> counts = new LinkedHashMap<>();
        long total = 0;
        for (LocalDate day = startDate; !day.isAfter(endDate); day = day.plusDays(1)) {
            List<Attendance> records = attendanceRepository.findByAttendanceDate(day);
            total += records.size();
            for (Attendance record : records) {
                String status = record.getStatus() == null || record.getStatus().isBlank()
                        ? "UNKNOWN" : record.getStatus().trim().toUpperCase(Locale.ROOT);
                counts.merge(status, 1L, Long::sum);
            }
        }
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("totalRecords", total);
        report.put("statusCounts", counts);
        return report;
    }

    public Map<String, Object> getFeeCollectionReport(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        List<FeePayment> payments = feePaymentRepository
                .findByPaymentDateGreaterThanEqualAndPaymentDateLessThan(
                        startDate.atStartOfDay(), endDate.plusDays(1).atStartOfDay());
        BigDecimal total = payments.stream()
                .map(FeePayment::getAmount)
                .filter(Objects::nonNull)
                .reduce(ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("paymentCount", payments.size());
        report.put("totalCollection", total);
        report.put("payments", payments);
        return report;
    }

    public Map<String, Object> getExpenseReport(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        List<Expense> expenses = expenseRepository.findByExpenseDateBetween(startDate, endDate);
        BigDecimal total = expenses.stream()
                .map(Expense::getAmount)
                .filter(Objects::nonNull)
                .reduce(ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("expenseCount", expenses.size());
        report.put("totalExpenses", total);
        report.put("expenses", expenses);
        return report;
    }

    public Map<String, Object> getExpenseBreakdown(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        List<Expense> expenses = expenseRepository.findByExpenseDateBetween(startDate, endDate);
        Map<String, BigDecimal> categories = expenses.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getCategory() == null || e.getCategory().isBlank()
                                ? "UNCATEGORIZED" : e.getCategory().trim(),
                        LinkedHashMap::new,
                        Collectors.reducing(ZERO,
                                e -> e.getAmount() == null ? ZERO : e.getAmount(),
                                BigDecimal::add)));
        BigDecimal total = categories.values().stream().reduce(ZERO, BigDecimal::add);
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("totalExpenses", total);
        report.put("categoryBreakdown", categories);
        return report;
    }

    public Map<String, Object> getSalaryReport(Integer year, Integer month) {
        if (year == null || year < 2000 || year > 2200 || month == null || month < 1 || month > 12) {
            throw new IllegalArgumentException("Valid year and month are required");
        }
        List<Salary> salaries = salaryRepository.findByYearAndMonth(year, String.valueOf(month));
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

    public Map<String, Object> getPendingFeesReport() {
        List<Fee> pendingFees = feeRepository.findAll().stream()
                .filter(fee -> calculateBalance(fee).compareTo(ZERO) > 0)
                .toList();
        BigDecimal totalPending = pendingFees.stream()
                .map(this::calculateBalance)
                .reduce(ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("pendingFeeCount", pendingFees.size());
        report.put("totalPendingAmount", totalPending);
        report.put("fees", pendingFees);
        return report;
    }

    public Map<String, Object> getSummary(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        BigDecimal income = feePaymentRepository.getTotalCollection(
                startDate.atStartOfDay(), endDate.plusDays(1).atStartOfDay());
        BigDecimal expenses = expenseRepository.getTotalExpense(startDate, endDate);
        income = income == null ? ZERO : income;
        expenses = expenses == null ? ZERO : expenses;

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("income", income);
        report.put("expenses", expenses);
        report.put("netIncome", income.subtract(expenses));
        return report;
    }

    private BigDecimal calculateBalance(Fee fee) {
        BigDecimal total = fee.getTotalAmount() == null ? ZERO : fee.getTotalAmount();
        BigDecimal discount = fee.getDiscount() == null ? ZERO : fee.getDiscount();
        BigDecimal paid = fee.getPaidAmount() == null ? ZERO : fee.getPaidAmount();
        BigDecimal balance = total.subtract(discount).subtract(paid);
        return balance.compareTo(ZERO) > 0 ? balance : ZERO;
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null || startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("Valid start and end dates are required");
        }
    }
}