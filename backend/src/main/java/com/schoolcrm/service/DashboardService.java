package com.schoolcrm.service;

import com.schoolcrm.dto.DashboardSummaryDTO;
import com.schoolcrm.entity.ServicePayment;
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
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private static final String DAYCARE = "DAYCARE";
    private static final String EXTRA_CURRICULAR = "EXTRA_CURRICULAR";
    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");
    private static final BigDecimal HUNDRED = new BigDecimal("100");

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
        LocalDateTime start = monthStart.atStartOfDay();
        LocalDateTime end = nextMonthStart.atStartOfDay();

        Long totalStudents = studentRepository.countByStatusIgnoreCase("Active");
        Long totalStaff = staffRepository.count();
        Long newEnquiries = enquiryRepository.countMonthlyEnquiries(monthStart, nextMonthStart);
        Long totalAdmissions = studentRepository.countAdmissions(monthStart, nextMonthStart);
        Long totalFeeRecords = feeRepository.count();

        BigDecimal pendingFees = zero(feeRepository.getTotalPendingFees());

        // School fee payments are persisted as CRM_FEE_PAYMENT_RECEIPTS.
        BigDecimal feesCollected = zero(
                feePaymentReceiptRepository.getTotalCollection(start, end));

        // Daycare and extra-curricular payments are persisted as CRM_SERVICE_PAYMENTS.
        List<ServicePayment> servicePayments =
                servicePaymentRepository.findByPaymentDateGreaterThanEqualAndPaymentDateLessThan(
                        start, end);

        BigDecimal daycareCollection = BigDecimal.ZERO;
        BigDecimal extraCurricularCollection = BigDecimal.ZERO;
        BigDecimal extraCurricularSchoolShare = BigDecimal.ZERO;

        for (ServicePayment payment : servicePayments) {
            BigDecimal amount = zero(payment.getAmount());
            String type = payment.getServiceType() == null
                    ? "" : payment.getServiceType().trim().toUpperCase(Locale.ROOT);

            if (DAYCARE.equals(type)) {
                daycareCollection = daycareCollection.add(amount);
            } else if (EXTRA_CURRICULAR.equals(type)) {
                extraCurricularCollection = extraCurricularCollection.add(amount);
                BigDecimal schoolPercent = zero(payment.getSchoolSharePercent());
                BigDecimal schoolShare = amount.multiply(schoolPercent)
                        .divide(HUNDRED, 2, RoundingMode.HALF_UP);
                extraCurricularSchoolShare = extraCurricularSchoolShare.add(schoolShare);
            }
        }

        // Gross daycare receipts belong to the school. For extra-curricular
        // payments only the school's contractual share is school income.
        BigDecimal monthlyIncome = feesCollected
                .add(daycareCollection)
                .add(extraCurricularSchoolShare);

        BigDecimal monthlyExpenses = zero(
                expenseRepository.getTotalExpense(monthStart, nextMonthStart));
        BigDecimal netIncome = monthlyIncome.subtract(monthlyExpenses);

        Long todayPresent = attendanceRepository.countTodayPresentOrLate(today);
        Long totalAttendance = attendanceRepository.countTodayAttendance(today);
        Long followUpsDue = enquiryRepository.countOpenFollowUpsDue(today);

        return new DashboardSummaryDTO(
                today,
                safeLong(totalStudents),
                safeLong(totalStaff),
                safeLong(newEnquiries),
                safeLong(totalAdmissions),
                safeLong(totalFeeRecords),
                pendingFees,
                feesCollected,
                daycareCollection,
                extraCurricularCollection,
                monthlyIncome,
                monthlyExpenses,
                netIncome,
                safeLong(todayPresent),
                safeLong(totalAttendance),
                safeLong(followUpsDue)
        );
    }

    private BigDecimal zero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private Long safeLong(Long value) {
        return value == null ? 0L : value;
    }
}
