
package com.schoolcrm.controller;

import java.util.List;
import java.util.Map;

import com.schoolcrm.service.AuthService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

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

    /**
     * Get all application users.
     * ADMIN access only.
     */
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllUsers() {

        List<Map<String, Object>> users = authService.listUsers();

        return ResponseEntity.ok(users);
    }

    /**
     * Update a user's role.
     * Allowed roles: ADMIN, TEACHER, OFFICE.
     */
    @PatchMapping("/{userId}/role")
    public ResponseEntity<ApiResponse> updateUserRole(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateRoleRequest request
    ) {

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

    /**
     * Activate or deactivate a user account.
     * ADMIN access only.
     */
    @PatchMapping("/{userId}/status")
    public ResponseEntity<ApiResponse> updateUserStatus(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateStatusRequest request
    ) {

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
        boolean active
    ) {
    }

    public record ApiResponse(
        boolean success,
        String message
    ) {
    }
}
