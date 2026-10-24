
package com.schoolcrm.service;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.schoolcrm.dto.LoginResponse;
import com.schoolcrm.entity.AuthUser;
import com.schoolcrm.entity.OtpVerification;
import com.schoolcrm.repository.AuthUserRepository;
import com.schoolcrm.repository.OtpVerificationRepository;

@Service
public class AuthService {

    private final AuthUserRepository userRepository;
    private final OtpVerificationRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final EmailService emailService;

    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.jwt.expiration-ms}")
    private long expirationMs;

    public AuthService(
            AuthUserRepository userRepository,
            OtpVerificationRepository otpRepository,
            PasswordEncoder passwordEncoder,
            JwtEncoder jwtEncoder,
            EmailService emailService) {

        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.emailService = emailService;
    }

    // ================= REGISTER =================

    @Transactional
    public String register(
            String name,
            String email,
            String password,
            String confirmPassword,
            String requestedRole) {

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Name is required");
        }

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }

        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Password is required");
        }

        if (confirmPassword == null
                || !password.equals(confirmPassword)) {
            throw new IllegalArgumentException("Passwords do not match");
        }

        String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

        String role = normalizeRole(requestedRole);

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalArgumentException(
                    "Email already registered");
        }

        String otp = generateOtp();

        AuthUser user = new AuthUser();
        user.setUsername(normalizedEmail);
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(password));

        // New accounts are not granted privileged roles automatically.
        user.setRole("PENDING");
        user.setRequestedRole(role);
        user.setActive(false);
        user.setEmailVerified(false);

        userRepository.save(user);

        OtpVerification verification =
                otpRepository.findByEmail(normalizedEmail)
                        .orElseGet(OtpVerification::new);

        verification.setEmail(normalizedEmail);
        verification.setOtpHash(passwordEncoder.encode(otp));
        verification.setExpiresAt(
                LocalDateTime.now().plusMinutes(5));
        verification.setAttempts(0);
        verification.setVerified(false);

        otpRepository.save(verification);

        emailService.sendOtpEmail(normalizedEmail, otp);

        return "Registration created. Please verify your email OTP.";
    }

    // ================= VERIFY OTP =================

    @Transactional
    public String verifyOtp(String email, String code) {

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }

        if (code == null || !code.matches("\\d{6}")) {
            throw new IllegalArgumentException(
                    "OTP must contain 6 digits");
        }

        String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

        OtpVerification verification =
                otpRepository.findByEmail(normalizedEmail)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "OTP not found. Please register again."));

        if (verification.isVerified()) {
            throw new IllegalArgumentException(
                    "Email already verified");
        }

        if (verification.getExpiresAt() == null
                || !verification.getExpiresAt()
                        .isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "OTP expired. Please request a new OTP.");
        }

        if (verification.getAttempts() >= 5) {
            throw new IllegalArgumentException(
                    "Too many attempts. Please request a new OTP.");
        }

        verification.setAttempts(verification.getAttempts() + 1);

        if (!passwordEncoder.matches(
                code, verification.getOtpHash())) {

            /*
             * IMPORTANT:
             * This save can still be rolled back because an exception
             * is thrown inside this transaction. Use a separate
             * transaction to guarantee failed-attempt persistence.
             */
            otpRepository.saveAndFlush(verification);

            throw new IllegalArgumentException("Invalid OTP");
        }

        AuthUser user = userRepository
                .findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        String requestedRole =
                normalizeRole(user.getRequestedRole());

        verification.setVerified(true);
        otpRepository.save(verification);

        user.setEmailVerified(true);

        if ("TEACHER".equals(requestedRole)) {
            user.setRole("TEACHER");
            user.setActive(true);
        } else {
            // Admin and Office accounts require explicit approval.
            user.setRole("PENDING");
            user.setActive(false);
        }

        userRepository.save(user);

        return "OTP verified successfully";
    }

    // ================= RESEND OTP =================

    @Transactional
    public String resendOtp(String email) {

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }

        String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

        AuthUser user = userRepository
                .findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (user.isEmailVerified()) {
            throw new IllegalArgumentException(
                    "Email already verified");
        }

        String otp = generateOtp();

        OtpVerification verification =
                otpRepository.findByEmail(normalizedEmail)
                        .orElseGet(OtpVerification::new);

        verification.setEmail(normalizedEmail);
        verification.setOtpHash(passwordEncoder.encode(otp));
        verification.setExpiresAt(
                LocalDateTime.now().plusMinutes(5));
        verification.setAttempts(0);
        verification.setVerified(false);

        otpRepository.save(verification);

        emailService.sendOtpEmail(normalizedEmail, otp);

        return "A new OTP has been sent to your email";
    }

    // ================= LOGIN - JWT =================

    @Transactional(readOnly = true)
    public LoginResponse login(String email, String password) {

        if (email == null || email.isBlank()
                || password == null || password.isBlank()) {
            throw new BadCredentialsException(
                    "Invalid email or password");
        }

        String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

        AuthUser user = userRepository
                .findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() ->
                        new BadCredentialsException(
                                "Invalid email or password"));

        if (!passwordEncoder.matches(
                password, user.getPassword())) {
            throw new BadCredentialsException(
                    "Invalid email or password");
        }

        if (!user.isEmailVerified()) {
            throw new BadCredentialsException(
                    "Please verify your email first");
        }

        if (!user.isActive()
                || user.getRole() == null
                || "PENDING".equalsIgnoreCase(user.getRole())) {
            throw new BadCredentialsException(
                    "Your account is awaiting approval");
        }

        String role = normalizeRole(user.getRole());

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("school-crm")
                .subject(user.getUsername())
                .issuedAt(now)
                .expiresAt(now.plusMillis(expirationMs))
                .id(UUID.randomUUID().toString())
                .claim("roles", List.of(role))
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .build();

        String token = jwtEncoder.encode(
                JwtEncoderParameters.from(header, claims))
                .getTokenValue();

        return new LoginResponse(
                token,
                user.getUsername(),
                role);
    }

    // ================= ADMIN APPROVAL =================

    @Transactional
    public String approveAdmin(Long userId, String approverName) {

        if (userId == null) {
            throw new IllegalArgumentException(
                    "User ID is required");
        }

        if (approverName == null || approverName.isBlank()) {
            throw new IllegalArgumentException(
                    "Approver name is required");
        }

        AuthUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (!user.isEmailVerified()) {
            throw new IllegalArgumentException(
                    "User must verify their email before approval");
        }

        String requestedRole =
                normalizeRole(user.getRequestedRole());

        if (!"ADMIN".equals(requestedRole)) {
            throw new IllegalArgumentException(
                    "This user has not requested the Admin role");
        }

        user.setRole("ADMIN");
        user.setActive(true);

        userRepository.save(user);

        return "Admin account approved successfully";
    }

    // ================= GENERATE OTP =================

    private String generateOtp() {
        return String.format(
                Locale.ROOT,
                "%06d",
                secureRandom.nextInt(1_000_000));
    }

    // ================= NORMALIZE ROLE =================

    private String normalizeRole(String requestedRole) {

        if (requestedRole == null || requestedRole.isBlank()) {
            throw new IllegalArgumentException("Role is required");
        }

        String role = requestedRole.trim()
                .toUpperCase(Locale.ROOT)
                .replace(' ', '_');

        if (role.startsWith("ROLE_")) {
            role = role.substring("ROLE_".length());
        }

        return switch (role) {
            case "TEACHER" -> "TEACHER";
            case "ADMIN" -> "ADMIN";
            case "OFFICE", "OFFICE_ADMIN" -> "OFFICE";
            default -> throw new IllegalArgumentException(
                    "Invalid role");
        };
    }
}
