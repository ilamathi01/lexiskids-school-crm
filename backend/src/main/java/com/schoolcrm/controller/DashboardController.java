
package com.schoolcrm.controller;

import com.schoolcrm.dto.DashboardSummaryDTO;
import com.schoolcrm.service.DashboardService;
import com.schoolcrm.service.ReportEventPublisher;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;
    private final ReportEventPublisher reportEventPublisher;

    public DashboardController(
            DashboardService dashboardService,
            ReportEventPublisher reportEventPublisher) {

        this.dashboardService = dashboardService;
        this.reportEventPublisher = reportEventPublisher;
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getDashboardSummary(
            Authentication authentication) {

        String role = validateRole(authentication);

        DashboardSummaryDTO summary =
                dashboardService.getDashboardSummary();

        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put("date", summary.date());

        if ("ADMIN".equals(role)) {

            response.put("totalStudents", summary.totalStudents());
            response.put("totalStaff", summary.totalStaff());
            response.put("newEnquiries", summary.newEnquiries());
            response.put("totalAdmissions", summary.totalAdmissions());
            response.put("totalFeeRecords", summary.totalFeeRecords());

            response.put("totalPendingFees", summary.pendingFees());
            response.put("monthlyFeeCollections", summary.feesCollected());

            response.put("daycareCollection", summary.daycareCollection());

            response.put(
                    "extraCurricularCollection",
                    summary.extraCurricularCollection()
            );

            response.put("monthlyIncome", summary.monthlyIncome());
            response.put("monthlyExpenses", summary.monthlyExpenses());
            response.put("monthlyBalance", summary.netIncome());

            response.put("todayPresent", summary.todayPresent());
            response.put("totalAttendance", summary.totalAttendance());
            response.put("followUpsDue", summary.followUpsDue());

        } else if ("TEACHER".equals(role)) {

            response.put("totalStudents", summary.totalStudents());
            response.put("todayPresent", summary.todayPresent());
            response.put("totalAttendance", summary.totalAttendance());

        } else if ("OFFICE".equals(role)) {

            response.put("newEnquiries", summary.newEnquiries());
            response.put("totalAdmissions", summary.totalAdmissions());
            response.put("totalFeeRecords", summary.totalFeeRecords());

            response.put("totalPendingFees", summary.pendingFees());
            response.put("monthlyFeeCollections", summary.feesCollected());

            response.put("daycareCollection", summary.daycareCollection());

            response.put(
                    "extraCurricularCollection",
                    summary.extraCurricularCollection()
            );

            response.put("followUpsDue", summary.followUpsDue());
        }

        return ResponseEntity.ok(response);
    }

    /**
     * Dashboard live updates.
     */
    @GetMapping(
            value = "/events",
            produces = MediaType.TEXT_EVENT_STREAM_VALUE
    )
    public SseEmitter subscribeToDashboardEvents(
            Authentication authentication) {

        validateRole(authentication);

        return reportEventPublisher.subscribe();
    }

    private String validateRole(Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new AccessDeniedException(
                    "Authentication required"
            );
        }

        return authentication.getAuthorities()
                .stream()
                .map(authority ->
                        authority.getAuthority()
                                .replaceFirst("^ROLE_", "")
                )
                .filter(role ->
                        role.equals("ADMIN")
                                || role.equals("TEACHER")
                                || role.equals("OFFICE")
                )
                .findFirst()
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Role is not allowed"
                        ));
    }
}
