
package com.schoolcrm.service;

import com.schoolcrm.dto.OtpRequest;
import com.schoolcrm.dto.RegisterRequest;
import com.schoolcrm.entity.AuthUser;
import com.schoolcrm.entity.OtpVerification;
import com.schoolcrm.repository.AuthUserRepository;
import com.schoolcrm.repository.OtpVerificationRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.mail.MailException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Locale;

@Service
public class RegistrationService {

    private static final Logger logger =
            LoggerFactory.getLogger(RegistrationService.class);

    private static final int OTP_EXPIRY_MINUTES = 5;
    private static final int MAX_ATTEMPTS = 5;

    private final AuthUserRepository userRepository;
    private final OtpVerificationRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    private final SecureRandom secureRandom = new SecureRandom();

    public RegistrationService(
            AuthUserRepository userRepository,
            OtpVerificationRepository otpRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService) {

        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    @Transactional
    public String register(RegisterRequest request) {

        String email = normalizeEmail(request.getEmail());

        if (!StringUtils.hasText(request.getFullName())) {
            throw new IllegalArgumentException(
                    "Full name is required");
        }

        if (!StringUtils.hasText(request.getPassword())
                || request.getPassword().length() < 8) {
            throw new IllegalArgumentException(
                    "Password must be at least 8 characters");
        }

        if (!request.getPassword().equals(
                request.getConfirmPassword())) {
            throw new IllegalArgumentException(
                    "Password and confirm password do not match");
        }

        String role = request.getRequestedRole() == null
                ? ""
                : request.getRequestedRole()
                        .trim()
                        .toUpperCase(Locale.ROOT);

        // Public registration cannot create ADMIN accounts.
        if (!role.equals("TEACHER")
                && !role.equals("OFFICE") && !role.equals("ADMIN") ) {
            throw new IllegalArgumentException(
                    "Public registration is allowed for TEACHER and OFFICE only");
        }

        if (userRepository.findByUsername(email).isPresent()) {
            throw new IllegalArgumentException(
                    "An account already exists for this email");
        }

        String otp = String.format(
                Locale.ROOT,
                "%06d",
                secureRandom.nextInt(1_000_000));

        OtpVerification verification = otpRepository
                .findByEmail(email)
                .orElseGet(OtpVerification::new);

        verification.setEmail(email);
        verification.setOtpHash(hashOtp(otp));
        verification.setExpiresAt(
                LocalDateTime.now().plusMinutes(
                        OTP_EXPIRY_MINUTES));
        verification.setAttempts(0);
        verification.setVerified(false);

        verification.setPendingFullName(
                request.getFullName().trim());

        verification.setPendingPasswordHash(
                passwordEncoder.encode(
                        request.getPassword()));

        verification.setPendingRole(role);

        // Save the pending registration before sending the email.
        otpRepository.saveAndFlush(verification);

        logger.info("OTP email sending started.");

        try {
            emailService.sendOtpEmail(email, otp);
        } catch (MailException exception) {
            logger.error(
                    "Unable to send registration OTP email.",
                    exception);

            throw new IllegalStateException(
                    "Unable to send OTP email. Check mail configuration and try again.",
                    exception);
        }

        logger.info("OTP email send request completed.");

        return "OTP sent to your email address. It expires in 5 minutes.";
    }

    @Transactional
    public String verifyOtp(OtpRequest request) {

        String email = normalizeEmail(request.getEmail());

        OtpVerification verification = otpRepository
                .findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "No pending registration found. Please register again."));

        if (verification.getAttempts() >= MAX_ATTEMPTS) {
            otpRepository.delete(verification);

            return "Too many incorrect attempts. Please register again.";
        }

        // OTP is expired at or after its expiry time.
        if (!verification.getExpiresAt()
                .isAfter(LocalDateTime.now())) {

            otpRepository.delete(verification);

            return "OTP expired. Please register again to receive a new OTP.";
        }

        String suppliedHash = hashOtp(request.getCode());

        boolean matches = MessageDigest.isEqual(
                verification.getOtpHash().getBytes(
                        StandardCharsets.UTF_8),
                suppliedHash.getBytes(
                        StandardCharsets.UTF_8));

        if (!matches) {

            int attempts = verification.getAttempts() + 1;
            verification.setAttempts(attempts);

            if (attempts >= MAX_ATTEMPTS) {
                otpRepository.delete(verification);

                return "Too many incorrect attempts. Please register again.";
            }

            otpRepository.save(verification);

            return "Invalid OTP. Please check the code and try again.";
        }

        if (!StringUtils.hasText(
                    verification.getPendingFullName())
                || !StringUtils.hasText(
                    verification.getPendingPasswordHash())
                || !StringUtils.hasText(
                    verification.getPendingRole())) {

            otpRepository.delete(verification);

            return "Registration details are incomplete. Please register again.";
        }

        String role = verification.getPendingRole();

        // Recheck role before creating the account.
        if (!role.equals("TEACHER")
                && !role.equals("OFFICE")) {

            otpRepository.delete(verification);

            return "Invalid registration role. Please register again.";
        }

        if (userRepository.findByUsername(email).isPresent()) {
            otpRepository.delete(verification);

            return "An account already exists for this email.";
        }

        AuthUser user = new AuthUser();

        // Email is used as the login username.
        user.setUsername(email);
        user.setFullName(
                verification.getPendingFullName());
        user.setPasswordHash(
                verification.getPendingPasswordHash());
        user.setRole(role);
        user.setActive(true);

        try {
            userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            logger.warn(
                    "Account creation failed due to a database constraint.");

            throw new IllegalArgumentException(
                    "An account already exists for this email.",
                    exception);
        }

        otpRepository.delete(verification);

        logger.info(
                "Registration completed for role {}.",
                role);

        return "Email verified and account created successfully. You can now log in using your email and password.";
    }

    private String normalizeEmail(String email) {

        if (!StringUtils.hasText(email)) {
            throw new IllegalArgumentException(
                    "Email is required");
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String hashOtp(String otp) {

        try {
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    otp.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException exception) {

            throw new IllegalStateException(
                    "Unable to process OTP securely",
                    exception);
        }
    }
}
