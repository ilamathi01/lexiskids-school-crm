
package com.schoolcrm.auth.dto;

import java.util.Objects;

public class LoginResponse {

    private final String token;
    private final String username;
    private final String role;
    private final String tokenType;

    public LoginResponse(
            String token,
            String username,
            String role
    ) {

        this.token = Objects.requireNonNull(
                token,
                "JWT token cannot be null"
        );

        this.username = Objects.requireNonNull(
                username,
                "Username cannot be null"
        );

        this.role = Objects.requireNonNull(
                role,
                "Role cannot be null"
        );

        this.tokenType = "Bearer";
    }

    public String getToken() {
        return token;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }

    public String getTokenType() {
        return tokenType;
    }
}
