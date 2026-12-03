
package com.schoolcrm.controller;

import com.schoolcrm.dto.ForgotPasswordRequest;
import com.schoolcrm.dto.VerifyResetOtpRequest;
import com.schoolcrm.dto.ResetPasswordRequest;
import com.schoolcrm.service.PasswordResetService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class PasswordResetController {

    private final PasswordResetService passwordResetService;

    public PasswordResetController(
            PasswordResetService passwordResetService) {
        this.passwordResetService = passwordResetService;
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {

        return ResponseEntity.ok(Map.of(
                "message",
                passwordResetService.requestReset(request)
        ));
    }

    @PostMapping("/verify-reset-otp")
    public ResponseEntity<Map<String, String>> verifyOtp(
            @Valid @RequestBody VerifyResetOtpRequest request) {

        return ResponseEntity.ok(Map.of(
                "message",
                passwordResetService.verifyOtp(request)
        ));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {

        return ResponseEntity.ok(Map.of(
                "message",
                passwordResetService.resetPassword(request)
        ));
    }
}
