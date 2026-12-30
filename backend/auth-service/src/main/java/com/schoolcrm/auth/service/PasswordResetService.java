
package com.schoolcrm.auth.service;

import com.schoolcrm.auth.dto.ForgotPasswordRequest;
import com.schoolcrm.auth.dto.ResetPasswordRequest;
import com.schoolcrm.auth.dto.VerifyResetOtpRequest;
import com.schoolcrm.auth.entity.AuthUser;
import com.schoolcrm.auth.entity.PasswordResetOtp;
import com.schoolcrm.auth.repository.AuthUserRepository;
import com.schoolcrm.auth.repository.PasswordResetOtpRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Locale;

@Service
public class PasswordResetService {

    private static final Logger logger = LoggerFactory.getLogger(PasswordResetService.class);

    private final AuthUserRepository userRepository;
    private final PasswordResetOtpRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.mail.from:}")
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

        // Fail consistently before account lookup so a missing SMTP setup cannot
        // be used to distinguish registered from unregistered email addresses.
        if (senderEmail == null || senderEmail.isBlank()) {
            throw new IllegalStateException("Password reset email is not configured. Set MAIL_FROM and SMTP credentials.");
        }

        AuthUser user = userRepository
                .findByUsernameIgnoreCase(email)
                .filter(AuthUser::isActive)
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
                .findByEmailIgnoreCaseForUpdate(email)
                .orElseGet(PasswordResetOtp::new);

        LocalDateTime now = LocalDateTime.now();
        // Per-account resend cooldown. Return the same public response to avoid
        // disclosing whether an account exists or is currently rate limited.
        if (reset.getRequestedAt() != null && reset.getRequestedAt().isAfter(now.minusSeconds(60))) {
            return "If the account exists, a reset OTP will be sent.";
        }

        reset.setEmail(email);
        reset.setOtpHash(passwordEncoder.encode(otp));
        reset.setExpiresAt(now.plusMinutes(5));
        reset.setRequestedAt(now);
        reset.setAttempts(0);
        reset.setVerified(false);

        otpRepository.save(reset);

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(senderEmail.trim());
            message.setTo(email);
            message.setSubject("Lexis Kids Password Reset OTP");
            message.setText(
                    "Your password reset OTP is: " + otp
                    + "\nThis OTP expires in 5 minutes."
                    + "\nIf you did not request this, ignore this email."
            );

            mailSender.send(message);

        } catch (RuntimeException ex) {
            logger.warn("Password reset OTP email delivery failed.", ex);
            otpRepository.deleteByEmailIgnoreCase(email);
            // Keep the same public response for registered and unregistered
            // addresses. Delivery failures are observable in server logs.
            return "If the account exists, a reset OTP will be sent.";
        }

        return "If the account exists, a reset OTP will be sent.";
    }

    // STEP 2: Verify OTP
    // Commit failed-attempt increments; otherwise RuntimeException rollback would
    // reset the counter and make the five-attempt protection ineffective.
    @Transactional(noRollbackFor = IllegalArgumentException.class)
    public String verifyOtp(VerifyResetOtpRequest request) {

        String email = normalize(request.email());

        PasswordResetOtp reset = otpRepository
                .findByEmailIgnoreCaseForUpdate(email)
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

        boolean matches = passwordEncoder.matches(request.otp(), reset.getOtpHash());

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
                .findByEmailIgnoreCaseForUpdate(email)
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

        boolean otpMatches = passwordEncoder.matches(request.otp(), reset.getOtpHash());
        if (!otpMatches) {
            throw new IllegalArgumentException("Invalid or expired OTP");
        }

        AuthUser user = userRepository
                .findByUsernameIgnoreCase(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Password reset could not be completed."
                        ));

        if (!user.isActive()) {
            throw new IllegalArgumentException("Password reset could not be completed.");
        }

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

}
