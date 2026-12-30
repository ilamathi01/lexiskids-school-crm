
package com.schoolcrm.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record DashboardSummaryDTO(

        LocalDate date,

        Long totalStudents,

        Long totalStaff,

        Long newEnquiries,

        Long totalAdmissions,

        Long totalFeeRecords,

        BigDecimal pendingFees,

        BigDecimal feesCollected,

        BigDecimal daycareCollection,

        BigDecimal extraCurricularCollection,

        BigDecimal monthlyIncome,

        BigDecimal monthlyExpenses,

        BigDecimal netIncome,

        Long todayPresent,

        Long totalAttendance,

        Long followUpsDue

) {

    public DashboardSummaryDTO {

        pendingFees = zeroIfNull(pendingFees);
        feesCollected = zeroIfNull(feesCollected);

        daycareCollection = zeroIfNull(daycareCollection);

        extraCurricularCollection =
                zeroIfNull(extraCurricularCollection);

        monthlyIncome = zeroIfNull(monthlyIncome);
        monthlyExpenses = zeroIfNull(monthlyExpenses);
        netIncome = zeroIfNull(netIncome);

        totalStudents = longIfNull(totalStudents);
        totalStaff = longIfNull(totalStaff);
        newEnquiries = longIfNull(newEnquiries);
        totalAdmissions = longIfNull(totalAdmissions);
        totalFeeRecords = longIfNull(totalFeeRecords);

        todayPresent = longIfNull(todayPresent);
        totalAttendance = longIfNull(totalAttendance);
        followUpsDue = longIfNull(followUpsDue);
    }

    private static BigDecimal zeroIfNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private static Long longIfNull(Long value) {
        return value == null ? 0L : value;
    }
}
