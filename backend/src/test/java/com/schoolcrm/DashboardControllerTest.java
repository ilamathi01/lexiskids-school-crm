
package com.schoolcrm;

import com.schoolcrm.controller.DashboardController;
import com.schoolcrm.dto.DashboardSummaryDTO;
import com.schoolcrm.service.DashboardService;

import org.junit.jupiter.api.Test;

import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.TestingAuthenticationToken;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DashboardControllerTest {

    @Test
    void teacherDashboardExcludesSensitiveFinancialTotals() {

        DashboardService service = mock(DashboardService.class);

        DashboardSummaryDTO summary = new DashboardSummaryDTO(
            LocalDate.of(2026, 12, 3),
            12L,
            4L,
            3L,
            2L,
            5L,
            BigDecimal.valueOf(1000),
            BigDecimal.valueOf(15000),
            BigDecimal.valueOf(2000),
            BigDecimal.valueOf(3000),
            BigDecimal.valueOf(20000),
            BigDecimal.valueOf(5000),
            BigDecimal.valueOf(15000),
            10L,
            12L,
            1L
        );

        when(service.getDashboardSummary())
            .thenReturn(summary);

        Authentication authentication =
            new TestingAuthenticationToken(
                "teacher@lexiskids.com",
                null,
                "ROLE_TEACHER"
            );

        DashboardController controller =
            new DashboardController(service);

        Map<String, Object> response =
            controller.getDashboardSummary(authentication).getBody();

        assertEquals(12L, response.get("totalStudents"));

        assertFalse(
            response.containsKey("monthlyExpenses")
        );

        assertFalse(
            response.containsKey("monthlyBalance")
        );
    }
}
