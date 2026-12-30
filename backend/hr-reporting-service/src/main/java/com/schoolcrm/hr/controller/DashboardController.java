
package com.schoolcrm.hr.controller;

import com.schoolcrm.hr.dto.DashboardSummaryDTO;
import com.schoolcrm.hr.service.DashboardService;

import org.springframework.http.ResponseEntity;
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
    public ResponseEntity<Map<String, Object>> getDashboardSummary(
        Authentication authentication
    ) {

        // Authentication validation
        if (authentication == null ||
            !authentication.isAuthenticated()) {

            throw new AccessDeniedException(
                "Authentication required"
            );
        }

        // Role validation
        String role = authentication.getAuthorities()
            .stream()
            .map(authority ->
                authority.getAuthority()
                    .replaceFirst("^ROLE_", "")
            )
            .filter(value ->
                value.equals("ADMIN")
                || value.equals("TEACHER")
                || value.equals("OFFICE")
            )
            .findFirst()
            .orElseThrow(() ->
                new AccessDeniedException(
                    "Role is not allowed"
                )
            );

        // Get dashboard data
        DashboardSummaryDTO summary =
            dashboardService.getDashboardSummary();

        Map<String, Object> response =
            new LinkedHashMap<>();

        response.put("date", summary.date());

        // ADMIN: Complete dashboard
        if ("ADMIN".equals(role)) {

            response.put(
                "totalStudents",
                summary.totalStudents()
            );

            response.put(
                "totalStaff",
                summary.totalStaff()
            );

            response.put(
                "newEnquiries",
                summary.newEnquiries()
            );

            response.put(
                "totalAdmissions",
                summary.totalAdmissions()
            );

            response.put(
                "totalFeeRecords",
                summary.totalFeeRecords()
            );

            response.put(
                "totalPendingFees",
                summary.pendingFees()
            );

            response.put(
                "monthlyFeeCollections",
                summary.feesCollected()
            );

            response.put(
                "daycareCollection",
                summary.daycareCollection()
            );

            response.put(
                "extraCurricularCollection",
                summary.extraCurricularCollection()
            );

            response.put(
                "monthlyIncome",
                summary.monthlyIncome()
            );

            response.put(
                "monthlyExpenses",
                summary.monthlyExpenses()
            );

            response.put(
                "monthlyBalance",
                summary.netIncome()
            );

            response.put(
                "todayPresent",
                summary.todayPresent()
            );

            response.put(
                "totalAttendance",
                summary.totalAttendance()
            );

            response.put(
                "followUpsDue",
                summary.followUpsDue()
            );
        }

        // TEACHER: Student and attendance information
        else if ("TEACHER".equals(role)) {

            response.put(
                "totalStudents",
                summary.totalStudents()
            );

            response.put(
                "todayPresent",
                summary.todayPresent()
            );

            response.put(
                "totalAttendance",
                summary.totalAttendance()
            );
        }

        // OFFICE: Enquiry and financial information
        else if ("OFFICE".equals(role)) {

            response.put(
                "newEnquiries",
                summary.newEnquiries()
            );

            response.put(
                "totalAdmissions",
                summary.totalAdmissions()
            );

            response.put(
                "totalFeeRecords",
                summary.totalFeeRecords()
            );

            response.put(
                "totalPendingFees",
                summary.pendingFees()
            );

            response.put(
                "monthlyFeeCollections",
                summary.feesCollected()
            );

            response.put(
                "daycareCollection",
                summary.daycareCollection()
            );

            response.put(
                "extraCurricularCollection",
                summary.extraCurricularCollection()
            );

            response.put(
                "followUpsDue",
                summary.followUpsDue()
            );
        }

        return ResponseEntity.ok(response);
    }
}
