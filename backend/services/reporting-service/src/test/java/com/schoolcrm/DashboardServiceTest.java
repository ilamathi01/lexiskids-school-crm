package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.schoolcrm.client.FinanceClient;
import com.schoolcrm.client.StudentClient;
import com.schoolcrm.repository.EnquiryRepository;
import com.schoolcrm.repository.StaffRepository;
import com.schoolcrm.service.DashboardService;
import java.math.BigDecimal;
import java.util.Map;
import org.junit.jupiter.api.Test;

class DashboardServiceTest {

    @Test
    void combinesFinanceAggregatesWithOtherServices() {
        StudentClient students = mock(StudentClient.class);
        StaffRepository staff = mock(StaffRepository.class);
        EnquiryRepository enquiries = mock(EnquiryRepository.class);
        FinanceClient finance = mock(FinanceClient.class);
        when(students.count()).thenReturn(12L);
        when(staff.count()).thenReturn(3L);
        when(enquiries.count()).thenReturn(4L);
        when(finance.dashboard(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any()))
                .thenReturn(Map.of("totalFeeRecords", 5, "totalPendingFees", 250.5,
                        "monthlyFeeCollections", 20000, "monthlyExpenses", 5000));

        Map<String, Object> summary = new DashboardService(students, staff, enquiries, finance).getDashboardSummary();

        assertEquals(12L, summary.get("totalStudents"));
        assertEquals(5, summary.get("totalFeeRecords"));
        assertEquals(new BigDecimal("15000"), summary.get("monthlyBalance"));
        assertEquals(new BigDecimal("250.5"), summary.get("totalPendingFees"));
    }
}
