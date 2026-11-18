package com.schoolcrm.controller;

import com.schoolcrm.service.DashboardService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public Map<String, Object> getDashboardSummary(Authentication authentication) {
        Map<String, Object> summary = dashboardService.getDashboardSummary();
        String role = authentication.getAuthorities().stream()
                .map(authority -> authority.getAuthority().replaceFirst("^ROLE_", ""))
                .filter(value -> value.equals("ADMIN") || value.equals("TEACHER") || value.equals("OFFICE"))
                .findFirst()
                .orElseThrow(() -> new org.springframework.security.access.AccessDeniedException("Role is not allowed"));

        if ("ADMIN".equals(role)) return summary;

        Map<String, Object> safeSummary = new LinkedHashMap<>();
        safeSummary.put("date", summary.get("date"));
        if ("TEACHER".equals(role)) {
            safeSummary.put("totalStudents", summary.get("totalStudents"));
            return safeSummary;
        }
        safeSummary.put("totalEnquiries", summary.get("totalEnquiries"));
        safeSummary.put("totalFeeRecords", summary.get("totalFeeRecords"));
        safeSummary.put("totalPendingFees", summary.get("totalPendingFees"));
        safeSummary.put("monthlyFeeCollections", summary.get("monthlyFeeCollections"));
        return safeSummary;
    }
}
