
package com.schoolcrm.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.schoolcrm.service.AuthService;

@RestController
@RequestMapping("/api/admin/users")
public class AdminApprovalController {

    private final AuthService authService;

    public AdminApprovalController(AuthService authService) {
        this.authService = authService;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/{userId}/approve")
    public ResponseEntity<Map<String, String>> approveAdmin(
            @PathVariable Long userId,
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Administrator authentication is required");
        }

        String message = authService.approveAdmin(
                userId,
                authentication.getName());

        return ResponseEntity.ok(
                Map.of("message", message));
    }
}
