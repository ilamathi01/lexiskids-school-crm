
package com.schoolcrm.service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.schoolcrm.dto.LoginRequest;
import com.schoolcrm.dto.LoginResponse;
import com.schoolcrm.entity.AuthUser;
import com.schoolcrm.repository.AuthUserRepository;

@Service
public class AuthService {

    private static final Logger logger =
            LoggerFactory.getLogger(AuthService.class);

    private static final String KEY_ID = "school-crm-hs256";

    private static final List<String> ALLOWED_ROLES =
            List.of("ADMIN", "TEACHER", "OFFICE");

    private final AuthUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;

    @Value("${app.jwt.expiration-ms:3600000}")
    private long expirationMs;

    public AuthService(
            AuthUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtEncoder jwtEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {

        if (request == null
                || !StringUtils.hasText(request.getUsername())
                || !StringUtils.hasText(request.getPassword())) {

            throw new BadCredentialsException(
                    "Invalid username or password");
        }

        if (expirationMs <= 0) {
            throw new IllegalStateException(
                    "JWT expiration must be greater than zero");
        }

        String username = request.getUsername()
                .trim()
                .toLowerCase(Locale.ROOT);

        AuthUser user = userRepository
                .findByUsernameIgnoreCase(username)
                .filter(AuthUser::isActive)
                .orElseThrow(() ->
                        new BadCredentialsException(
                                "Invalid username or password"));

        String storedHash = user.getPasswordHash();

        if (!StringUtils.hasText(storedHash)
                || !passwordEncoder.matches(
                        request.getPassword(),
                        storedHash)) {

            throw new BadCredentialsException(
                    "Invalid username or password");
        }

        String role = user.getRole();

        if (!StringUtils.hasText(role)
                || !ALLOWED_ROLES.contains(role)) {

            throw new BadCredentialsException(
                    "Invalid username or password");
        }

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("school-crm")
                .subject(user.getUsername())
                .issuedAt(now)
                .expiresAt(now.plusMillis(expirationMs))
                .claim("roles", List.of(role))
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .keyId(KEY_ID)
                .build();

        String token = jwtEncoder
                .encode(JwtEncoderParameters.from(header, claims))
                .getTokenValue();

        logger.info("User authentication successful.");

        return new LoginResponse(
                token,
                user.getUsername(),
                role);
    }

    @Transactional
    public String approveAdmin(Long userId, String approvedBy) {

        if (!StringUtils.hasText(approvedBy)) {
            throw new AccessDeniedException(
                    "Approving administrator identity is required");
        }

        AuthUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User not found"));

        if (!"ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new IllegalArgumentException(
                    "The selected user does not have the ADMIN role");
        }

        if (user.getUsername().equalsIgnoreCase(
                approvedBy.trim())) {

            throw new AccessDeniedException(
                    "An administrator cannot approve their own account");
        }

        if (user.isActive()) {
            return "Admin account is already approved";
        }

        user.setActive(true);
        userRepository.save(user);

        logger.info("An admin account was approved.");

        return "Admin account approved successfully";
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listUsers() {

        return userRepository.findAll().stream()
                .map(user -> Map.<String, Object>of(
                        "id", user.getId(),
                        "username", user.getUsername(),
                        "fullName", user.getFullName() == null
                                ? ""
                                : user.getFullName(),
                        "role", user.getRole(),
                        "active", user.isActive()))
                .toList();
    }

    @Transactional
    public String updateUserRole(
            Long userId,
            String role,
            String updatedBy) {

        if (!StringUtils.hasText(updatedBy)) {
            throw new AccessDeniedException(
                    "Administrator identity is required");
        }

        String normalizedRole = role == null
                ? ""
                : role.trim().toUpperCase(Locale.ROOT);

        if (!ALLOWED_ROLES.contains(normalizedRole)) {
            throw new IllegalArgumentException(
                    "Role must be ADMIN, TEACHER or OFFICE");
        }

        AuthUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (user.getUsername().equalsIgnoreCase(updatedBy.trim())) {
            throw new AccessDeniedException(
                    "An administrator cannot change their own role");
        }

        user.setRole(normalizedRole);
        userRepository.save(user);

        logger.info("User role updated by an administrator.");

        return "User role updated successfully";
    }
}
