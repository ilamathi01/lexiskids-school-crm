package com.schoolcrm.hr.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;

import com.schoolcrm.hr.client.DomainAggregationClient;
import com.schoolcrm.hr.dto.DashboardSummaryDTO;
import com.schoolcrm.hr.repository.StaffRepository;
import org.springframework.stereotype.Service;

@Service
public class DashboardService {

    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    private final StaffRepository staffRepository;
    private final DomainAggregationClient aggregationClient;

    public DashboardService(
            StaffRepository staffRepository,
            DomainAggregationClient aggregationClient) {
        this.staffRepository = staffRepository;
        this.aggregationClient = aggregationClient;
    }

    public DashboardSummaryDTO getDashboardSummary() {
        Map<String, Object> academic = aggregationClient.getAcademicMetrics();
        Map<String, Object> finance = aggregationClient.getFinanceMetrics();

        LocalDate today = academic.get("date") != null
                ? LocalDate.parse(academic.get("date").toString())
                : LocalDate.now(APP_ZONE);

        long totalStaff = staffRepository.count();

        BigDecimal feesCollected = toDecimal(finance.get("feesCollected"));
        BigDecimal daycareCollection = toDecimal(finance.get("daycareCollection"));
        BigDecimal extraCurricularCollection = toDecimal(finance.get("extraCurricularCollection"));
        BigDecimal extraCurricularSchoolShare = toDecimal(finance.get("extraCurricularSchoolShare"));
        BigDecimal monthlyIncome = feesCollected.add(daycareCollection).add(extraCurricularSchoolShare);
        BigDecimal monthlyExpenses = toDecimal(finance.get("monthlyExpenses"));
        BigDecimal netIncome = monthlyIncome.subtract(monthlyExpenses);

        return new DashboardSummaryDTO(
                today,
                toLong(academic.get("totalStudents")),
                totalStaff,
                toLong(academic.get("newEnquiries")),
                toLong(academic.get("totalAdmissions")),
                toLong(finance.get("totalFeeRecords")),
                toDecimal(finance.get("pendingFees")),
                feesCollected,
                daycareCollection,
                extraCurricularCollection,
                monthlyIncome,
                monthlyExpenses,
                netIncome,
                toLong(academic.get("todayPresent")),
                toLong(academic.get("totalAttendance")),
                toLong(academic.get("followUpsDue"))
        );
    }

    private long toLong(Object value) {
        if (value instanceof Number n) {
            return n.longValue();
        }
        return value == null ? 0L : Long.parseLong(value.toString());
    }

    private BigDecimal toDecimal(Object value) {
        if (value instanceof BigDecimal decimal) {
            return decimal;
        }
        if (value instanceof Number n) {
            return new BigDecimal(n.toString());
        }
        return value == null ? BigDecimal.ZERO : new BigDecimal(value.toString());
    }
}
