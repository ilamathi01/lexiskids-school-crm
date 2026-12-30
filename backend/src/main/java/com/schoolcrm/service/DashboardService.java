
package com.schoolcrm.service;

import com.schoolcrm.dto.DashboardSummaryDTO;

import com.schoolcrm.repository.StudentRepository;
import com.schoolcrm.repository.StaffRepository;
import com.schoolcrm.repository.EnquiryRepository;
import com.schoolcrm.repository.AttendanceRepository;
import com.schoolcrm.repository.FeeRepository;
import com.schoolcrm.repository.FeePaymentRepository;
import com.schoolcrm.repository.ExpenseRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private static final String DAYCARE = "DAYCARE";
    private static final String EXTRA_CURRICULAR =
            "EXTRA_CURRICULAR";

    private static final ZoneId APP_ZONE =
            ZoneId.of("Asia/Kolkata");

    private final StudentRepository studentRepository;
    private final StaffRepository staffRepository;
    private final EnquiryRepository enquiryRepository;
    private final AttendanceRepository attendanceRepository;
    private final FeeRepository feeRepository;
    private final FeePaymentRepository feePaymentRepository;
    private final ExpenseRepository expenseRepository;

    public DashboardService(
            StudentRepository studentRepository,
            StaffRepository staffRepository,
            EnquiryRepository enquiryRepository,
            AttendanceRepository attendanceRepository,
            FeeRepository feeRepository,
            FeePaymentRepository feePaymentRepository,
            ExpenseRepository expenseRepository) {

        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.enquiryRepository = enquiryRepository;
        this.attendanceRepository = attendanceRepository;
        this.feeRepository = feeRepository;
        this.feePaymentRepository = feePaymentRepository;
        this.expenseRepository = expenseRepository;
    }

    public DashboardSummaryDTO getDashboardSummary() {

        LocalDate today = LocalDate.now(APP_ZONE);

        YearMonth currentMonth = YearMonth.from(today);

        LocalDate monthStart = currentMonth.atDay(1);

        LocalDate nextMonthStart =
                currentMonth.plusMonths(1).atDay(1);

        LocalDateTime startDateTime =
                monthStart.atStartOfDay();

        LocalDateTime endDateTime =
                nextMonthStart.atStartOfDay();

        // Active students
        Long totalStudents =
                studentRepository.countByStatusIgnoreCase("Active");

        // Total staff
        Long totalStaff =
                staffRepository.count();

        // Monthly enquiries
        Long newEnquiries =
                enquiryRepository.countMonthlyEnquiries(
                        monthStart,
                        nextMonthStart
                );

        // Monthly admissions
        Long totalAdmissions =
                studentRepository.countAdmissions(
                        monthStart,
                        nextMonthStart
                );

        // Total fee records
        Long totalFeeRecords =
                feeRepository.count();

        // Pending fees
        BigDecimal pendingFees = defaultZero(
                feeRepository.getTotalPendingFees()
        );

        // All fee collections during current month
        BigDecimal feesCollected = defaultZero(
                feePaymentRepository.getTotalCollection(
                        startDateTime,
                        endDateTime
                )
        );

        // Daycare collection
        BigDecimal daycareCollection = defaultZero(
                feePaymentRepository.getCollectionByFeeType(
                        startDateTime,
                        endDateTime,
                        DAYCARE
                )
        );

        // Extra-curricular collection
        BigDecimal extraCurricularCollection = defaultZero(
                feePaymentRepository.getCollectionByFeeType(
                        startDateTime,
                        endDateTime,
                        EXTRA_CURRICULAR
                )
        );

        // Avoid double-counting category collections.
        BigDecimal monthlyIncome = feesCollected;

        // Monthly expenses
        BigDecimal monthlyExpenses = defaultZero(
                expenseRepository.getTotalExpense(
                        monthStart,
                        nextMonthStart
                )
        );

        // Net income
        BigDecimal netIncome =
                monthlyIncome.subtract(monthlyExpenses);

        // Today's attendance
        Long todayPresent =
                attendanceRepository.countTodayPresentOrLate(today);

        Long totalAttendance =
                attendanceRepository.countTodayAttendance(today);

        // Pending follow-ups
        Long followUpsDue =
                enquiryRepository.countOpenFollowUpsDue(today);

        return new DashboardSummaryDTO(
                today,
                defaultLong(totalStudents),
                defaultLong(totalStaff),
                defaultLong(newEnquiries),
                defaultLong(totalAdmissions),
                defaultLong(totalFeeRecords),
                pendingFees,
                feesCollected,
                daycareCollection,
                extraCurricularCollection,
                monthlyIncome,
                monthlyExpenses,
                netIncome,
                defaultLong(todayPresent),
                defaultLong(totalAttendance),
                defaultLong(followUpsDue)
        );
    }

    private BigDecimal defaultZero(BigDecimal value) {

        return value == null
                ? BigDecimal.ZERO
                : value;
    }

    private Long defaultLong(Long value) {

        return value == null
                ? 0L
                : value;
    }
}
