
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

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private static final String DAYCARE = "DAYCARE";
    private static final String EXTRA_CURRICULAR = "EXTRA_CURRICULAR";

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
        ExpenseRepository expenseRepository
    ) {
        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.enquiryRepository = enquiryRepository;
        this.attendanceRepository = attendanceRepository;
        this.feeRepository = feeRepository;
        this.feePaymentRepository = feePaymentRepository;
        this.expenseRepository = expenseRepository;
    }

    public DashboardSummaryDTO getDashboardSummary() {

        LocalDate today = LocalDate.now();

        YearMonth currentMonth = YearMonth.from(today);

        LocalDate monthStart = currentMonth.atDay(1);

        LocalDate nextMonthStart =
            currentMonth.plusMonths(1).atDay(1);

        LocalDateTime startDateTime =
            monthStart.atStartOfDay();

        LocalDateTime endDateTime =
            nextMonthStart.atStartOfDay();

        // 1. Total students
        Long totalStudents =
            studentRepository.count();

        // 2. Total staff
        Long totalStaff =
            staffRepository.count();

        // 3. Monthly enquiries
        Long newEnquiries =
            enquiryRepository.countMonthlyEnquiries(
                monthStart,
                nextMonthStart
            );

        // 4. Monthly admissions
        Long totalAdmissions =
            studentRepository.countAdmissions(
                monthStart,
                nextMonthStart
            );

        // 5. Total fee records
        Long totalFeeRecords =
            feeRepository.count();

        // 6. Total pending fees
        BigDecimal pendingFees = defaultZero(
            feeRepository.getTotalPendingFees()
        );

        // 7. Monthly fee collections
        BigDecimal feesCollected = defaultZero(
            feePaymentRepository.getTotalCollection(
                startDateTime,
                endDateTime
            )
        );

        // 8. Daycare collection
        BigDecimal daycareCollection = defaultZero(
            feePaymentRepository.getCollectionByFeeType(
                startDateTime,
                endDateTime,
                DAYCARE
            )
        );

        // 9. Extra-curricular collection
        BigDecimal extraCurricularCollection = defaultZero(
            feePaymentRepository.getCollectionByFeeType(
                startDateTime,
                endDateTime,
                EXTRA_CURRICULAR
            )
        );

        // 10. Monthly income
        BigDecimal monthlyIncome = feesCollected;

        // 11. Monthly expenses
        BigDecimal monthlyExpenses = defaultZero(
            expenseRepository.getTotalExpense(
                monthStart,
                nextMonthStart
            )
        );

        // 12. Net income
        BigDecimal netIncome =
            monthlyIncome.subtract(monthlyExpenses);

        // 13. Today's present students
        Long todayPresent =
            attendanceRepository.countTodayPresent(today);

        // 14. Today's total attendance records
        Long totalAttendance =
            attendanceRepository.countTodayAttendance(today);

        // 15. Due follow-ups
        Long followUpsDue =
            enquiryRepository.countByFollowUpDoneFalseAndNextFollowUpDateLessThanEqual(
                today
            );

        return new DashboardSummaryDTO(
            today,
            totalStudents,
            totalStaff,
            newEnquiries,
            totalAdmissions,
            totalFeeRecords,
            pendingFees,
            feesCollected,
            daycareCollection,
            extraCurricularCollection,
            monthlyIncome,
            monthlyExpenses,
            netIncome,
            todayPresent,
            totalAttendance,
            followUpsDue
        );
    }

    private BigDecimal defaultZero(BigDecimal value) {

        return value == null
            ? BigDecimal.ZERO
            : value;
    }
}
