
package com.schoolcrm;

import com.schoolcrm.controller.DashboardController;
import com.schoolcrm.service.DashboardService;

import org.junit.jupiter.api.Test;

import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.TestingAuthenticationToken;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DashboardControllerTest {

    @Test
    void teacherDashboardExcludesSensitiveFinancialTotals() {

        DashboardService service = mock(DashboardService.class);

        Map<String, Object> summary = new LinkedHashMap<>();

        summary.put("totalStudents", 12);
        summary.put("monthlyExpenses", 5000);
        summary.put("monthlyBalance", 15000);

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
            controller.getDashboardSummary(authentication);

        assertEquals(12, response.get("totalStudents"));

        assertFalse(
            response.containsKey("monthlyExpenses")
        );

        assertFalse(
            response.containsKey("monthlyBalance")
        );
    }
}
