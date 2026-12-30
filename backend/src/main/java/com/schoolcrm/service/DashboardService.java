package com.schoolcrm.service;

import com.schoolcrm.dto.DashboardSummaryDTO;
import com.schoolcrm.repository.AttendanceRepository;
import com.schoolcrm.repository.EnquiryRepository;
import com.schoolcrm.repository.ExpenseRepository;
import com.schoolcrm.repository.FeePaymentReceiptRepository;
import com.schoolcrm.repository.FeeRepository;
import com.schoolcrm.repository.ServicePaymentRepository;
import com.schoolcrm.repository.StaffRepository;
import com.schoolcrm.repository.StudentRepository;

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
    private static final String EXTRA_CURRICULAR = "EXTRA_CURRICULAR";
    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    private final StudentRepository studentRepository;
    private final StaffRepository staffRepository;
    private final EnquiryRepository enquiryRepository;
    private final AttendanceRepository attendanceRepository;
    private final FeeRepository feeRepository;
    private final FeePaymentReceiptRepository feePaymentReceiptRepository;
    private final ServicePaymentRepository servicePaymentRepository;
    private final ExpenseRepository expenseRepository;

    public DashboardService(
            StudentRepository studentRepository,
            StaffRepository staffRepository,
            EnquiryRepository enquiryRepository,
            AttendanceRepository attendanceRepository,
            FeeRepository feeRepository,
            FeePaymentReceiptRepository feePaymentReceiptRepository,
            ServicePaymentRepository servicePaymentRepository,
            ExpenseRepository expenseRepository
    ) {
        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.enquiryRepository = enquiryRepository;
        this.attendanceRepository = attendanceRepository;
        this.feeRepository = feeRepository;
        this.feePaymentReceiptRepository = feePaymentReceiptRepository;
        this.servicePaymentRepository = servicePaymentRepository;
        this.expenseRepository = expenseRepository;
    }

    public DashboardSummaryDTO getDashboardSummary() {
        LocalDate today = LocalDate.now(APP_ZONE);
        YearMonth currentMonth = YearMonth.from(today);

        LocalDate monthStart = currentMonth.atDay(1);
        LocalDate nextMonthStart = currentMonth.plusMonths(1).atDay(1);

        LocalDateTime startDateTime = monthStart.atStartOfDay();
        LocalDateTime endDateTime = nextMonthStart.atStartOfDay();

        Long totalStudents =
                studentRepository.countByStatusIgnoreCase("Active");
        Long totalStaff = staffRepository.count();

        Long newEnquiries = enquiryRepository.countMonthlyEnquiries(
                monthStart, nextMonthStart);
        Long totalAdmissions = studentRepository.countAdmissions(
                monthStart, nextMonthStart);

        Long totalFeeRecords = feeRepository.count();
        BigDecimal pendingFees = defaultZero(
                feeRepository.getTotalPendingFees());

        // The production Fees screen records payments in
        // CRM_FEE_PAYMENT_RECEIPTS, not the legacy CRM_FEE_PAYMENTS table.
        BigDecimal feesCollected = defaultZero(
                feePaymentReceiptRepository.getTotalCollection(
                        startDateTime, endDateTime));

        // Daycare and extra-curricular payments are stored in
        // CRM_SERVICE_PAYMENTS.
        BigDecimal daycareCollection = defaultZero(
                servicePaymentRepository.getTotalCollectionByServiceType(
                        DAYCARE, startDateTime, endDateTime));

        BigDecimal extraCurricularCollection = defaultZero(
                servicePaymentRepository.getTotalCollectionByServiceType(
                        EXTRA_CURRICULAR, startDateTime, endDateTime));

        // Only the school's share is school income. The provider's share
        // must not inflate the school's net income.
        BigDecimal extraCurricularSchoolShare = defaultZero(
                servicePaymentRepository.getSchoolShareCollectionByServiceType(
                        EXTRA_CURRICULAR, startDateTime, endDateTime));

        BigDecimal monthlyIncome = feesCollected
                .add(daycareCollection)
                .add(extraCurricularSchoolShare);

        BigDecimal monthlyExpenses = defaultZero(
                expenseRepository.getTotalExpense(
                        monthStart, nextMonthStart));

        BigDecimal netIncome = monthlyIncome.subtract(monthlyExpenses);

        Long todayPresent =
                attendanceRepository.countTodayPresentOrLate(today);
        Long totalAttendance =
                attendanceRepository.countTodayAttendance(today);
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
        return value == null ? BigDecimal.ZERO : value;
    }

    private Long defaultLong(Long value) {
        return value == null ? 0L : value;
    }
}
