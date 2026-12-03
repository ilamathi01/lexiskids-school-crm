
package com.schoolcrm.controller;

import java.util.Map;
import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.schoolcrm.service.AuthService;
import com.schoolcrm.dto.UpdateUserRoleRequest;

@RestController
@RequestMapping("/api/admin/users")
public class AdminApprovalController {

    private final AuthService authService;

    public AdminApprovalController(AuthService authService) {
        this.authService = authService;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> users() {
        return ResponseEntity.ok(authService.listUsers());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{userId}/role")
    public ResponseEntity<Map<String, String>> updateRole(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateUserRoleRequest request,
            Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Administrator authentication is required");
        }
        return ResponseEntity.ok(Map.of(
                "message",
                authService.updateUserRole(
                        userId,
                        request.getRole(),
                        authentication.getName())));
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
