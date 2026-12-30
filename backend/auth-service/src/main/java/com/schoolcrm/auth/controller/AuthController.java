package com.schoolcrm.auth.controller;

import com.schoolcrm.auth.dto.LoginRequest;
import com.schoolcrm.auth.dto.LoginResponse;
import com.schoolcrm.auth.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * Authenticates a user and returns a JWT access token.
     * POST /api/auth/login
     *
     * Authentication failures are handled centrally by the security
     * authentication entry point and GlobalExceptionHandler, depending
     * on whether the exception occurs in the security filter chain or MVC.
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        return ResponseEntity.ok(authService.login(request));
    }
}
