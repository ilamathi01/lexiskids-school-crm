
package com.schoolcrm.service;

import com.schoolcrm.dto.ForgotPasswordRequest;
import com.schoolcrm.dto.ResetPasswordRequest;
import com.schoolcrm.dto.VerifyResetOtpRequest;
import com.schoolcrm.identity.entity.AuthUser;
import com.schoolcrm.identity.entity.PasswordResetOtp;
import com.schoolcrm.identity.repository.AuthUserRepository;
import com.schoolcrm.identity.repository.PasswordResetOtpRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Locale;

@Service
public class PasswordResetService {

    private final AuthUserRepository userRepository;
    private final PasswordResetOtpRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${spring.mail.username}")
    private String senderEmail;

    public PasswordResetService(
            AuthUserRepository userRepository,
            PasswordResetOtpRepository otpRepository,
            PasswordEncoder passwordEncoder,
            JavaMailSender mailSender) {

        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
    }

    // STEP 1: Request password-reset OTP
    @Transactional
    public String requestReset(ForgotPasswordRequest request) {

        String email = normalize(request.email());

        AuthUser user = userRepository
                .findByUsername(email)
                .orElse(null);

        // Do not disclose whether the account exists.
        if (user == null) {
            return "If the account exists, a reset OTP will be sent.";
        }

        String otp = String.format(
                "%06d",
                secureRandom.nextInt(1_000_000)
        );

        PasswordResetOtp reset = otpRepository
                .findByEmailIgnoreCase(email)
                .orElseGet(PasswordResetOtp::new);

        reset.setEmail(email);
        reset.setOtpHash(hashOtp(otp));
        reset.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        reset.setAttempts(0);
        reset.setVerified(false);

        otpRepository.save(reset);

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(senderEmail);
            message.setTo(email);
            message.setSubject("Lexis Kids Password Reset OTP");
            message.setText(
                    "Your password reset OTP is: " + otp
                    + "\nThis OTP expires in 5 minutes."
                    + "\nIf you did not request this, ignore this email."
            );

            mailSender.send(message);

        } catch (RuntimeException ex) {
            otpRepository.deleteByEmailIgnoreCase(email);

            throw new IllegalStateException(
                    "Unable to send reset email. Please try again."
            );
        }

        return "If the account exists, a reset OTP will be sent.";
    }

    // STEP 2: Verify OTP
    @Transactional
    public String verifyOtp(VerifyResetOtpRequest request) {

        String email = normalize(request.email());

        PasswordResetOtp reset = otpRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Invalid or expired OTP"
                        ));

        if (reset.getExpiresAt() == null
                || !reset.getExpiresAt().isAfter(LocalDateTime.now())) {

            otpRepository.delete(reset);

            throw new IllegalArgumentException(
                    "Invalid or expired OTP"
            );
        }

        if (reset.isVerified()) {
            throw new IllegalArgumentException(
                    "OTP has already been verified. Reset your password."
            );
        }

        if (reset.getAttempts() >= 5) {
            otpRepository.delete(reset);

            throw new IllegalArgumentException(
                    "Too many attempts. Request a new OTP."
            );
        }

        reset.setAttempts(reset.getAttempts() + 1);

        String suppliedHash = hashOtp(request.otp());

        boolean matches = MessageDigest.isEqual(
                reset.getOtpHash().getBytes(StandardCharsets.UTF_8),
                suppliedHash.getBytes(StandardCharsets.UTF_8)
        );

        if (!matches) {
            otpRepository.save(reset);

            throw new IllegalArgumentException(
                    "Invalid or expired OTP"
            );
        }

        reset.setVerified(true);
        otpRepository.save(reset);

        return "OTP verified successfully.";
    }

    // STEP 3: Set new password
    @Transactional
    public String resetPassword(ResetPasswordRequest request) {

        String email = normalize(request.email());

        PasswordResetOtp reset = otpRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Please request and verify an OTP first."
                        ));

        if (!reset.isVerified()
                || reset.getExpiresAt() == null
                || !reset.getExpiresAt().isAfter(LocalDateTime.now())) {

            throw new IllegalArgumentException(
                    "OTP verification is missing or expired."
            );
        }

        AuthUser user = userRepository
                .findByUsername(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Password reset could not be completed."
                        ));

        PasswordPolicy.validate(request.newPassword(), email);

        user.setPasswordHash(
                passwordEncoder.encode(request.newPassword())
        );

        userRepository.save(user);
        otpRepository.delete(reset);

        return "Password reset successfully.";
    }

    private String normalize(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException(
                    "Email is required."
            );
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String hashOtp(String otp) {
        try {
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    otp.getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getEncoder().encodeToString(hash);

        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Unable to process OTP."
            );
        }
    }
}
