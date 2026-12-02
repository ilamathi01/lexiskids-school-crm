
package com.schoolcrm.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.*;

import com.schoolcrm.dto.LoginRequest;
import com.schoolcrm.dto.LoginResponse;
import com.schoolcrm.service.AuthService;
import com.schoolcrm.service.DemoAuthService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final DemoAuthService demoAuthService;

    public AuthController(
            AuthService authService,
            DemoAuthService demoAuthService) {

        this.authService = authService;
        this.demoAuthService = demoAuthService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        return ResponseEntity.ok(
                authService.login(request));
    }

    @PostMapping("/demo-login")
    public ResponseEntity<LoginResponse> demoLogin(
            @Valid @RequestBody LoginRequest request) {

        return ResponseEntity.ok(
                demoAuthService.login(request));
    }

    @GetMapping("/demo-status")
    public DemoStatusResponse demoStatus() {
        return new DemoStatusResponse(demoAuthService.isEnabled());
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorResponse> handleBadCredentials(
            BadCredentialsException exception) {

        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponse(
                        "Invalid username or password"));
    }

    public record ErrorResponse(String message) {
    }

    public record DemoStatusResponse(boolean enabled) {
    }
}
