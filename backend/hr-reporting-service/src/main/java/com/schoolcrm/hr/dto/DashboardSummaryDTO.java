
package com.schoolcrm.hr.dto;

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

) {}
