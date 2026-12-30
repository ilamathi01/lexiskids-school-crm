
package com.schoolcrm.service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
    private static final String ISSUER = "school-crm";
    private static final String AUDIENCE = "school-crm-api";

    private static final Set<String> ALLOWED_ROLES =
            Set.of("ADMIN", "TEACHER", "OFFICE");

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

        if (!StringUtils.hasText(role)) {
            throw new BadCredentialsException(
                    "Invalid username or password");
        }

        role = role.trim().toUpperCase(Locale.ROOT);

        if (!ALLOWED_ROLES.contains(role)) {
            throw new BadCredentialsException(
                    "Invalid username or password");
        }

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .audience(List.of(AUDIENCE))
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
    public void updateUserRole(
            Long userId,
            String role) {

        String normalizedRole = role == null
                ? ""
                : role.trim().toUpperCase(Locale.ROOT);

        if (!ALLOWED_ROLES.contains(normalizedRole)) {
            throw new IllegalArgumentException(
                    "Unsupported user role");
        }

        AuthUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User not found"));

        user.setRole(normalizedRole);

        userRepository.save(user);

        logger.info("User role updated.");
    }

    @Transactional
    public void updateUserStatus(
            Long userId,
            boolean active) {

        AuthUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User not found"));

        user.setActive(active);

        userRepository.save(user);

        logger.info("User account status updated.");
    }
}
