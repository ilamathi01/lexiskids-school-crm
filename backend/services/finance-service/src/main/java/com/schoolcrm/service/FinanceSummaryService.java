package com.schoolcrm.service;

import com.schoolcrm.finance.entity.Expense;
import com.schoolcrm.finance.entity.Fee;
import com.schoolcrm.finance.entity.FeePayment;
import com.schoolcrm.finance.repository.ExpenseRepository;
import com.schoolcrm.finance.repository.FeePaymentRepository;
import com.schoolcrm.finance.repository.FeeRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Aggregates over finance data for the reporting service, which must not read these tables itself. */
@Service
@Transactional(readOnly = true)
public class FinanceSummaryService {

    private final FeeRepository fees;
    private final FeePaymentRepository payments;
    private final ExpenseRepository expenses;

    public FinanceSummaryService(FeeRepository fees, FeePaymentRepository payments, ExpenseRepository expenses) {
        this.fees = fees;
        this.payments = payments;
        this.expenses = expenses;
    }

    public Map<String, Object> dashboard(LocalDate start, LocalDate end) {
        validate(start, end);
        List<Fee> allFees = fees.findAll();
        BigDecimal pending = allFees.stream().map(this::balance).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal collected = sum(paymentsBetween(start, end).stream().map(FeePayment::getAmount).toList());
        BigDecimal spent = sum(expenses.findByExpenseDateBetween(start, end).stream().map(Expense::getAmount).toList());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalFeeRecords", allFees.size());
        result.put("totalPendingFees", pending);
        result.put("monthlyFeeCollections", collected);
        result.put("monthlyExpenses", spent);
        return result;
    }

    public Map<String, Object> feeCollectionReport(LocalDate start, LocalDate end) {
        validate(start, end);
        List<FeePayment> inRange = paymentsBetween(start, end);
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", start);
        report.put("endDate", end);
        report.put("paymentCount", inRange.size());
        report.put("totalCollection", sum(inRange.stream().map(FeePayment::getAmount).toList()));
        report.put("payments", inRange);
        return report;
    }

    public Map<String, Object> expenseReport(LocalDate start, LocalDate end) {
        validate(start, end);
        List<Expense> inRange = expenses.findByExpenseDateBetween(start, end);
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", start);
        report.put("endDate", end);
        report.put("expenseCount", inRange.size());
        report.put("totalExpenses", sum(inRange.stream().map(Expense::getAmount).toList()));
        report.put("expenses", inRange);
        return report;
    }

    public Map<String, Object> pendingFeesReport() {
        List<Fee> pending = fees.findAll().stream().filter(f -> balance(f).signum() > 0).toList();
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("pendingFeeCount", pending.size());
        report.put("totalPendingAmount",
                pending.stream().map(this::balance).reduce(BigDecimal.ZERO, BigDecimal::add));
        report.put("fees", pending);
        return report;
    }

    private List<FeePayment> paymentsBetween(LocalDate start, LocalDate end) {
        return payments.findAll().stream()
                .filter(p -> p.getPaymentDate() != null)
                .filter(p -> {
                    LocalDate date = p.getPaymentDate().toLocalDate();
                    return !date.isBefore(start) && !date.isAfter(end);
                })
                .toList();
    }

    private BigDecimal sum(List<BigDecimal> amounts) {
        return amounts.stream().filter(a -> a != null).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal balance(Fee fee) {
        BigDecimal total = fee.getTotalAmount() == null ? BigDecimal.ZERO : fee.getTotalAmount();
        BigDecimal discount = fee.getDiscount() == null ? BigDecimal.ZERO : fee.getDiscount();
        BigDecimal paid = fee.getPaidAmount() == null ? BigDecimal.ZERO : fee.getPaidAmount();
        BigDecimal balance = total.subtract(discount).subtract(paid);
        return balance.signum() > 0 ? balance : BigDecimal.ZERO;
    }

    private void validate(LocalDate start, LocalDate end) {
        if (start == null || end == null || start.isAfter(end)) {
            throw new IllegalArgumentException("Valid start and end dates are required");
        }
    }
}
