
package com.schoolcrm.auth.controller;

import java.util.List;
import java.util.Map;

import com.schoolcrm.auth.service.AuthService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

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
     * Retrieve all users.
     * ADMIN only.
     */
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllUsers() {

        List<Map<String, Object>> users = authService.listUsers();

        return ResponseEntity.ok(users);
    }

    /**
     * Update a user's role.
     * ADMIN only.
     */
    @PatchMapping("/{userId}/role")
    public ResponseEntity<ApiResponse> updateUserRole(
            @PathVariable("userId")
            @Positive(message = "User ID must be greater than zero")
            Long userId,

            @Valid
            @RequestBody
            UpdateRoleRequest request
    ) {

        String message = authService.updateUserRole(
                userId,
                request.role()
        );

        return ResponseEntity.ok(
                new ApiResponse(true, message)
        );
    }

    /**
     * Update a user's active status.
     * ADMIN only.
     */
    @PatchMapping("/{userId}/status")
    public ResponseEntity<ApiResponse> updateUserStatus(
            @PathVariable("userId")
            @Positive(message = "User ID must be greater than zero")
            Long userId,

            @Valid
            @RequestBody
            UpdateStatusRequest request
    ) {

        String message = authService.updateUserStatus(
                userId,
                request.active()
        );

        return ResponseEntity.ok(
                new ApiResponse(true, message)
        );
    }

    /**
     * Role update request.
     */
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

    /**
     * User status update request.
     */
    public record UpdateStatusRequest(

            @NotNull(message = "Active status is required")
            Boolean active

    ) {
    }

    /**
     * Standard response for update operations.
     */
    public record ApiResponse(
            boolean success,
            String message
    ) {
    }
}
