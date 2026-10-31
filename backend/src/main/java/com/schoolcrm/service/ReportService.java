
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    private final AttendanceRepository attendanceRepository;
    private final FeeRepository feeRepository;
    private final FeePaymentRepository feePaymentRepository;
    private final ExpenseRepository expenseRepository;
    private final SalaryRepository salaryRepository;

    public ReportService(
            AttendanceRepository attendanceRepository,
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
