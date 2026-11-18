
package com.schoolcrm.service;

import com.schoolcrm.entity.Fee;
import com.schoolcrm.entity.FeePayment;
import com.schoolcrm.repository.EnquiryRepository;
import com.schoolcrm.repository.ExpenseRepository;
import com.schoolcrm.repository.FeePaymentRepository;
import com.schoolcrm.repository.FeeRepository;
import com.schoolcrm.repository.StaffRepository;
import com.schoolcrm.repository.StudentRepository;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final StudentRepository studentRepository;
    private final StaffRepository staffRepository;
    private final EnquiryRepository enquiryRepository;
    private final FeeRepository feeRepository;
    private final FeePaymentRepository feePaymentRepository;
    private final ExpenseRepository expenseRepository;

    public DashboardService(
        StudentRepository studentRepository,
        StaffRepository staffRepository,
        EnquiryRepository enquiryRepository,
        FeeRepository feeRepository,
        FeePaymentRepository feePaymentRepository,
        ExpenseRepository expenseRepository
    ) {
        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.enquiryRepository = enquiryRepository;
        this.feeRepository = feeRepository;
        this.feePaymentRepository = feePaymentRepository;
        this.expenseRepository = expenseRepository;
    }

    public Map<String, Object> getDashboardSummary() {
        LocalDate today = LocalDate.now();

        YearMonth currentMonth = YearMonth.now();
        LocalDate monthStart = currentMonth.atDay(1);
        LocalDate monthEnd = currentMonth.atEndOfMonth();

        List<Fee> fees = feeRepository.findAll();
        List<FeePayment> payments = feePaymentRepository.findAll();

        BigDecimal totalPendingFees = fees.stream()
            .map(this::calculateBalance)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal monthlyCollections = payments.stream()
            .filter(payment -> payment.getPaymentDate() != null)
            .filter(payment -> {
                LocalDate paymentDate =
                    payment.getPaymentDate().toLocalDate();

                return !paymentDate.isBefore(monthStart)
                    && !paymentDate.isAfter(monthEnd);
            })
            .map(FeePayment::getAmount)
            .filter(amount -> amount != null)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalExpenses = expenseRepository
            .findByExpenseDateBetween(monthStart, monthEnd)
            .stream()
            .map(expense -> expense.getAmount())
            .filter(amount -> amount != null)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> dashboard = new LinkedHashMap<>();

        dashboard.put("date", today);
        dashboard.put("totalStudents", studentRepository.count());
        dashboard.put("totalStaff", staffRepository.count());
        dashboard.put("totalEnquiries", enquiryRepository.count());
        dashboard.put("totalFeeRecords", fees.size());
        dashboard.put("totalPendingFees", totalPendingFees);
        dashboard.put("monthlyFeeCollections", monthlyCollections);
        dashboard.put("monthlyExpenses", totalExpenses);
        dashboard.put(
            "monthlyBalance",
            monthlyCollections.subtract(totalExpenses)
        );

        return dashboard;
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
}
