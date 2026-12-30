package com.schoolcrm.hr;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.schoolcrm.hr.client.DomainAggregationClient;
import com.schoolcrm.hr.dto.DashboardSummaryDTO;
import com.schoolcrm.hr.entity.Salary;
import com.schoolcrm.hr.repository.SalaryRepository;
import com.schoolcrm.hr.repository.StaffRepository;
import com.schoolcrm.hr.service.DashboardService;
import com.schoolcrm.hr.service.ReportService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class DashboardAndReportAggregationTest {

    @Mock
    private StaffRepository staffRepository;
    @Mock
    private SalaryRepository salaryRepository;
    @Mock
    private DomainAggregationClient aggregationClient;

    private DashboardService dashboardService;
    private ReportService reportService;

    @BeforeEach
    void setUp() {
        dashboardService = new DashboardService(staffRepository, aggregationClient);
        reportService = new ReportService(aggregationClient, salaryRepository);
    }

    @Test
    void aggregatesDashboardAcrossHrAcademicAndFinance() {
        when(staffRepository.count()).thenReturn(7L);
        when(aggregationClient.getAcademicMetrics()).thenReturn(Map.of(
                "date", "2026-04-15",
                "totalStudents", 42,
                "newEnquiries", 8,
                "totalAdmissions", 5,
                "todayPresent", 38,
                "totalAttendance", 40,
                "followUpsDue", 3
        ));
        when(aggregationClient.getFinanceMetrics()).thenReturn(Map.of(
                "totalFeeRecords", 50,
                "pendingFees", new BigDecimal("18000.00"),
                "feesCollected", new BigDecimal("25000.00"),
                "daycareCollection", new BigDecimal("6000.00"),
                "extraCurricularCollection", new BigDecimal("5000.00"),
                "extraCurricularSchoolShare", new BigDecimal("1500.00"),
                "monthlyExpenses", new BigDecimal("11000.00")
        ));

        DashboardSummaryDTO summary = dashboardService.getDashboardSummary();

        assertThat(summary.date()).isEqualTo(LocalDate.of(2026, 4, 15));
        assertThat(summary.totalStudents()).isEqualTo(42L);
        assertThat(summary.totalStaff()).isEqualTo(7L);
        assertThat(summary.monthlyIncome()).isEqualByComparingTo("32500.00");
        assertThat(summary.netIncome()).isEqualByComparingTo("21500.00");
        assertThat(summary.followUpsDue()).isEqualTo(3L);
    }

    @Test
    void filtersSalaryReportByNumericAndNamedMonth() {
        Salary april = new Salary();
        april.setId(1L);
        april.setStaffId(2L);
        april.setYear(2026);
        april.setMonth("April");
        april.setNetSalary(new BigDecimal("22000.00"));
        april.setPaymentStatus("PAID");

        Salary may = new Salary();
        may.setId(2L);
        may.setStaffId(3L);
        may.setYear(2026);
        may.setMonth("May");
        may.setNetSalary(new BigDecimal("25000.00"));

        when(salaryRepository.findByYear(2026)).thenReturn(List.of(april, may));

        Map<String, Object> report = reportService.getSalaryReport(2026, 4);

        assertThat(report.get("staffSalaryRecords")).isEqualTo(1);
        assertThat((BigDecimal) report.get("totalNetSalary")).isEqualByComparingTo("22000.00");
    }
}
