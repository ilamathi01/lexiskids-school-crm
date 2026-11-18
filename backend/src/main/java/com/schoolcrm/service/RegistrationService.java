package com.schoolcrm.service;

import com.schoolcrm.dto.OtpRequest;
import com.schoolcrm.dto.RegisterRequest;
import com.schoolcrm.entity.AuthUser;
import com.schoolcrm.entity.OtpVerification;
import com.schoolcrm.repository.AuthUserRepository;
import com.schoolcrm.repository.OtpVerificationRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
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
    private static final int MAX_BCRYPT_BYTES = 72;

    private final AuthUserRepository userRepository;
    private final OtpVerificationRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    /**
     * Set this only during initial deployment to bootstrap the first ADMIN.
     * The account still has to verify ownership of this email address.
     */
    @Value("${app.registration.bootstrap-admin-email:}")
    private String bootstrapAdminEmail;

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

        if (request == null) {
            throw new IllegalArgumentException(
                    "Registration details are required");
        }

        String email = normalizeEmail(request.getEmail());

        if (!StringUtils.hasText(request.getFullName())) {
            throw new IllegalArgumentException(
                    "Full name is required");
        }

        String fullName = request.getFullName().trim();

        if (fullName.length() > 150) {
            throw new IllegalArgumentException(
                    "Full name must not exceed 150 characters");
        }

        String password = request.getPassword();

        if (!StringUtils.hasText(password)
                || password.length() < 8) {
            throw new IllegalArgumentException(
                    "Password must contain at least 8 characters");
        }

        if (password.getBytes(StandardCharsets.UTF_8).length
                > MAX_BCRYPT_BYTES) {
            throw new IllegalArgumentException(
                    "Password is too long");
        }

        if (!password.equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException(
                    "Password and confirm password do not match");
        }

        String role = request.getRequestedRole() == null
                ? ""
                : request.getRequestedRole()
                        .trim()
                        .toUpperCase(Locale.ROOT);

<<<<<<< HEAD
        // Public registration cannot create ADMIN accounts.
        if (!role.equals("TEACHER")
                && !role.equals("OFFICE")) {
=======
        if (!role.equals("ADMIN")
                && !role.equals("TEACHER")
                && !role.equals("OFFICE")) {

>>>>>>> origin/master
            throw new IllegalArgumentException(
                    "Invalid registration role");
        }

        if (userRepository.findByUsernameIgnoreCase(email).isPresent()) {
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
                LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES));
        verification.setAttempts(0);
        verification.setVerified(false);
        verification.setPendingFullName(fullName);
        verification.setPendingPasswordHash(
                passwordEncoder.encode(password));
        verification.setPendingRole(role);

        otpRepository.saveAndFlush(verification);

        try {
            emailService.sendOtpEmail(email, otp);
        } catch (MailException exception) {

            logger.error("Registration OTP email delivery failed.");

            throw new IllegalStateException(
                    "Unable to send OTP email. Please try again.",
                    exception);
        }

        return "OTP sent to your email address. It expires in 5 minutes.";
    }

    @Transactional
    public String verifyOtp(OtpRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "OTP verification details are required");
        }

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

        if (verification.getExpiresAt() == null
                || !verification.getExpiresAt()
                        .isAfter(LocalDateTime.now())) {

            otpRepository.delete(verification);

            return "OTP expired. Please register again.";
        }

        if (!StringUtils.hasText(request.getCode())) {
            throw new IllegalArgumentException(
                    "OTP code is required");
        }

        String suppliedHash = hashOtp(request.getCode().trim());

        boolean matches = MessageDigest.isEqual(
                verification.getOtpHash().getBytes(StandardCharsets.UTF_8),
                suppliedHash.getBytes(StandardCharsets.UTF_8));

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

        String role = verification.getPendingRole();

        if (!StringUtils.hasText(verification.getPendingFullName())
                || !StringUtils.hasText(
                        verification.getPendingPasswordHash())
                || !StringUtils.hasText(role)) {

            otpRepository.delete(verification);

            return "Registration details are incomplete. Please register again.";
        }

        if (!role.equals("ADMIN")
                && !role.equals("TEACHER")
                && !role.equals("OFFICE")) {

            otpRepository.delete(verification);

            return "Invalid registration role. Please register again.";
        }

        if (userRepository.findByUsernameIgnoreCase(email).isPresent()) {
            otpRepository.delete(verification);

            return "An account already exists for this email.";
        }

        AuthUser user = new AuthUser();

        user.setUsername(email);
        user.setFullName(verification.getPendingFullName());
        user.setPasswordHash(
                verification.getPendingPasswordHash());
        user.setRole(role);

        // Anyone may request any advertised staff role. Publicly requested
        // ADMIN accounts must not grant themselves administrative access.
        // Bootstrap is restricted to the configured email and only while no
        // active ADMIN exists; all later ADMIN requests need admin approval.
        boolean bootstrapAdmin = "ADMIN".equals(role)
                && StringUtils.hasText(bootstrapAdminEmail)
                && email.equalsIgnoreCase(bootstrapAdminEmail.trim())
                && !userRepository.existsByRoleAndActiveTrue("ADMIN");
        user.setActive(!"ADMIN".equals(role) || bootstrapAdmin);

        try {
            userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {

            logger.warn(
                    "Registration failed because of a database constraint.");

            throw new IllegalArgumentException(
                    "An account already exists for this email.");
        }

        otpRepository.delete(verification);

        logger.info("Registration completed for role {} (active: {}).",
                role, user.isActive());

        if ("ADMIN".equals(role) && !user.isActive()) {
            return "Email verified. Your administrator account is pending approval by an existing administrator.";
        }

        return "Email verified and account created successfully. You can now log in.";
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
