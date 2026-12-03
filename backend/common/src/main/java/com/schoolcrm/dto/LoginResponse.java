
package com.schoolcrm.dto;

public class LoginResponse {

    private String token;
    private String username;
    private String role;
    private String tokenType = "Bearer";

    public LoginResponse(String token, String username, String role) {
        this.token = token;
        this.username = username;
        this.role = role;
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
