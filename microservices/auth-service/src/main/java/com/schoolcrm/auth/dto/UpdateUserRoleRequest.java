package com.schoolcrm.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class UpdateUserRoleRequest {

    @NotBlank(message = "Role is required")
    @Pattern(
        regexp = "(?i)^(ADMIN|TEACHER|OFFICE)$",
        message = "Role must be ADMIN, TEACHER or OFFICE"
    )
    private String role;

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }
}
