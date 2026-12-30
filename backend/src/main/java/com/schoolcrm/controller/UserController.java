
package com.schoolcrm.controller;

import java.util.List;
import java.util.Map;

import com.schoolcrm.service.AuthService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.validation.annotation.Validated;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@Validated
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    // =====================================================
    // GET ALL USERS
    // ADMIN ONLY
    // =====================================================

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllUsers() {

        List<Map<String, Object>> users =
                authService.listUsers();

        return ResponseEntity.ok(users);
    }

    // =====================================================
    // UPDATE USER ROLE
    // ADMIN ONLY
    // =====================================================

    @PatchMapping("/{userId}/role")
    public ResponseEntity<ApiResponse> updateUserRole(
            @PathVariable @Positive Long userId,
            @Valid @RequestBody UpdateRoleRequest request) {

        String message = authService.updateUserRole(
                userId,
                request.role()
        );

        return ResponseEntity.ok(
                new ApiResponse(
                        true,
                        message
                )
        );
    }

    // =====================================================
    // UPDATE USER STATUS
    // ADMIN ONLY
    // =====================================================

    @PatchMapping("/{userId}/status")
    public ResponseEntity<ApiResponse> updateUserStatus(
            @PathVariable @Positive Long userId,
            @Valid @RequestBody UpdateStatusRequest request) {

        String message = authService.updateUserStatus(
                userId,
                request.active()
        );

        return ResponseEntity.ok(
                new ApiResponse(
                        true,
                        message
                )
        );
    }

    // =====================================================
    // REQUEST DTOs
    // =====================================================

    public record UpdateRoleRequest(

            @NotBlank(message = "Role is required")
            @Pattern(
                    regexp = "ADMIN|TEACHER|OFFICE",
                    flags = Pattern.Flag.CASE_INSENSITIVE,
                    message = "Role must be ADMIN, TEACHER, or OFFICE"
            )
            String role

    ) {
    }

    public record UpdateStatusRequest(

            @NotNull(message = "Active status is required")
            Boolean active

    ) {
    }

    // =====================================================
    // API RESPONSE
    // =====================================================

    public record ApiResponse(
            boolean success,
            String message
    ) {
    }
}
