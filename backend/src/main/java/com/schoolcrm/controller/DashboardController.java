
package com.schoolcrm.controller;

import com.schoolcrm.dto.DashboardSummaryDTO;
import com.schoolcrm.service.DashboardService;

import org.springframework.security.access.AccessDeniedException;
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

    public DashboardController(
        DashboardService dashboardService
    ) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public Map<String, Object> getDashboardSummary(
        Authentication authentication
    ) {

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("Authentication required");
        }

        String role = authentication.getAuthorities()
            .stream()
            .map(authority ->
                authority.getAuthority().replaceFirst("^ROLE_", "")
            )
            .filter(value ->
                value.equals("ADMIN")
                || value.equals("TEACHER")
                || value.equals("OFFICE")
            )
            .findFirst()
            .orElseThrow(() ->
                new AccessDeniedException("Role is not allowed")
            );

        DashboardSummaryDTO summary =
            dashboardService.getDashboardSummary();

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("date", summary.date());

        if ("ADMIN".equals(role)) {

            response.put("totalStudents", summary.totalStudents());
            response.put("totalStaff", summary.totalStaff());
            response.put("totalEnquiries", summary.totalEnquiries());
            response.put("totalFeeRecords", summary.totalFeeRecords());
            response.put("totalPendingFees", summary.totalPendingFees());
            response.put("monthlyFeeCollections", summary.monthlyFeeCollections());
            response.put("monthlyExpenses", summary.monthlyExpenses());
            response.put("monthlyBalance", summary.monthlyBalance());

        } else if ("TEACHER".equals(role)) {

            response.put("totalStudents", summary.totalStudents());

        } else if ("OFFICE".equals(role)) {

            response.put("totalEnquiries", summary.totalEnquiries());
            response.put("totalFeeRecords", summary.totalFeeRecords());
            response.put("totalPendingFees", summary.totalPendingFees());
            response.put("monthlyFeeCollections", summary.monthlyFeeCollections());
        }

        return response;
    }
}
