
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

        // 1. Application date (India timezone)
        LocalDate today = LocalDate.now(APP_ZONE);

        YearMonth currentMonth = YearMonth.from(today);

        LocalDate monthStart = currentMonth.atDay(1);

        LocalDate nextMonthStart =
            currentMonth.plusMonths(1).atDay(1);

        LocalDateTime startDateTime =
            monthStart.atStartOfDay();

        LocalDateTime endDateTime =
            nextMonthStart.atStartOfDay();

        // 2. Active students
        Long totalStudents =
            studentRepository.countByStatusIgnoreCase("Active");

        // 3. Total staff
        Long totalStaff =
            staffRepository.count();

        // 4. Current month enquiries
        Long newEnquiries =
            enquiryRepository.countMonthlyEnquiries(
                monthStart,
                nextMonthStart
            );

        // 5. Current month admissions
        Long totalAdmissions =
            studentRepository.countAdmissions(
                monthStart,
                nextMonthStart
            );

        // 6. Total fee records
        Long totalFeeRecords =
            feeRepository.count();

        // 7. Total outstanding fees
        BigDecimal pendingFees = defaultZero(
            feeRepository.getTotalPendingFees()
        );

        // 8. All fee collections during current month
        // Includes school, daycare and extra-curricular payments.
        BigDecimal feesCollected = defaultZero(
            feePaymentRepository.getTotalCollection(
                startDateTime,
                endDateTime
            )
        );

        // 9. Daycare collection (subset of feesCollected)
        BigDecimal daycareCollection = defaultZero(
            feePaymentRepository.getCollectionByFeeType(
                startDateTime,
                endDateTime,
                DAYCARE
            )
        );

        // 10. Extra-curricular collection (subset of feesCollected)
        BigDecimal extraCurricularCollection = defaultZero(
            feePaymentRepository.getCollectionByFeeType(
                startDateTime,
                endDateTime,
                EXTRA_CURRICULAR
            )
        );

        // 11. Total monthly income
        // Do NOT add daycare and extra-curricular again.
        BigDecimal monthlyIncome = feesCollected;

        // 12. Monthly expenses
        BigDecimal monthlyExpenses = defaultZero(
            expenseRepository.getTotalExpense(
                monthStart,
                nextMonthStart
            )
        );

        // 13. Net income
        BigDecimal netIncome =
            monthlyIncome.subtract(monthlyExpenses);

        // 14. Today's present + late students
        Long todayPresent =
            attendanceRepository.countTodayPresentOrLate(today);

        // 15. Today's attendance records
        Long totalAttendance =
            attendanceRepository.countTodayAttendance(today);

        // 16. Pending follow-ups
        // Excludes completed and Lost enquiries.
        Long followUpsDue =
            enquiryRepository.countOpenFollowUpsDue(today);

        return new DashboardSummaryDTO(
            today,
            totalStudents,
            totalStaff,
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
