
package com.schoolcrm.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.schoolcrm.dto.LoginRequest;
import com.schoolcrm.dto.LoginResponse;
import com.schoolcrm.dto.OtpRequest;
import com.schoolcrm.dto.RegisterRequest;
import com.schoolcrm.service.AuthService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;

@RestController
@RequestMapping("/api/auth")
@Validated
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // LOGIN
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        LoginResponse response = authService.login(
                request.getEmail(),
                request.getPassword()
        );

        return ResponseEntity.ok(response);
    }

    // REGISTER
    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(
            @Valid @RequestBody RegisterRequest request) {

        String message = authService.register(
                request.getFullName(),
                request.getEmail(),
                request.getPassword(),
                request.getConfirmPassword(),
                request.getRequestedRole()
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", message));
    }

    // VERIFY OTP
    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String, String>> verifyOtp(
            @Valid @RequestBody OtpRequest request) {

        String message = authService.verifyOtp(
                request.getEmail(),
                request.getCode()
        );

        return ResponseEntity.ok(
                Map.of("message", message)
        );
    }

    // RESEND OTP
    @PostMapping("/resend-otp")
    public ResponseEntity<Map<String, String>> resendOtp(
            @Valid @RequestBody ResendOtpRequest request) {

        String message = authService.resendOtp(
                request.email().trim()
        );

        return ResponseEntity.ok(
                Map.of("message", message)
        );
    }

    // INVALID LOGIN
    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorResponse> handleBadCredentials(
            BadCredentialsException exception) {

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponse(
                        "Invalid email or password"
                ));
    }

    // INVALID REQUEST / BUSINESS VALIDATION
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleBadRequest(
            IllegalArgumentException exception) {

        String message = exception.getMessage();

        if (message == null || message.isBlank()) {
            message = "Invalid request";
        }

        return ResponseEntity.badRequest()
                .body(new ErrorResponse(message));
    }

    // VALIDATION FAILURE
    @ExceptionHandler(
            org.springframework.web.bind.MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationErrors(
            org.springframework.web.bind.MethodArgumentNotValidException exception) {

        String message = exception.getBindingResult()
                .getFieldErrors()
                .stream()
                .findFirst()
                .map(error -> error.getDefaultMessage())
                .filter(value -> value != null && !value.isBlank())
                .orElse("Invalid request");

        return ResponseEntity.badRequest()
                .body(new ErrorResponse(message));
    }

    // RESEND OTP REQUEST DTO
    public record ResendOtpRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email
    ) {
    }

    // STANDARD ERROR RESPONSE
    public record ErrorResponse(String message) {
    }
}
