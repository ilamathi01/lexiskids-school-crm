
package com.schoolcrm.service;

import com.schoolcrm.dto.DashboardSummaryDTO;

import com.schoolcrm.repository.StudentRepository;
import com.schoolcrm.repository.StaffRepository;
import com.schoolcrm.repository.EnquiryRepository;
import com.schoolcrm.repository.FeeRepository;
import com.schoolcrm.repository.FeePaymentRepository;
import com.schoolcrm.repository.ExpenseRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;

@Service
@Transactional(readOnly = true)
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

    public DashboardSummaryDTO getDashboardSummary() {

        LocalDate today = LocalDate.now();

        YearMonth currentMonth = YearMonth.now();

        LocalDate monthStart = currentMonth.atDay(1);

        LocalDate nextMonthStart =
            currentMonth.plusMonths(1).atDay(1);

        LocalDateTime startDateTime =
            monthStart.atStartOfDay();

        LocalDateTime endDateTime =
            nextMonthStart.atStartOfDay();

        Long totalStudents = studentRepository.count();

        Long totalStaff = staffRepository.count();

        Long totalEnquiries = enquiryRepository.count();

        Long totalFeeRecords = feeRepository.count();

        BigDecimal totalPendingFees =
            defaultZero(feeRepository.getTotalPendingFees());

        BigDecimal monthlyCollections =
            defaultZero(
                feePaymentRepository.getTotalCollection(
                    startDateTime,
                    endDateTime
                )
            );

        BigDecimal monthlyExpenses =
            defaultZero(
                expenseRepository.getTotalExpense(
                    monthStart,
                    nextMonthStart
                )
            );

        BigDecimal monthlyBalance =
            monthlyCollections.subtract(monthlyExpenses);

        return new DashboardSummaryDTO(
            today,
            totalStudents,
            totalStaff,
            totalEnquiries,
            totalFeeRecords,
            totalPendingFees,
            monthlyCollections,
            monthlyExpenses,
            monthlyBalance
        );
    }

    private BigDecimal defaultZero(BigDecimal value) {

        return value == null
            ? BigDecimal.ZERO
            : value;
    }
}
