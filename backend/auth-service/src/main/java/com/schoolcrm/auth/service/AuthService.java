
package com.schoolcrm.auth.service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.schoolcrm.auth.dto.LoginRequest;
import com.schoolcrm.auth.dto.LoginResponse;
import com.schoolcrm.auth.entity.AuthUser;
import com.schoolcrm.common.exception.ResourceNotFoundException;
import com.schoolcrm.auth.repository.AuthUserRepository;

@Service
public class AuthService {

    private static final Logger logger =
            LoggerFactory.getLogger(AuthService.class);

    private static final String KEY_ID = com.schoolcrm.auth.config.JwtEncoderConfig.KEY_ID;
    private static final String ISSUER = "school-crm";
    private static final String AUDIENCE = "school-crm-api";
    private static final String ADMIN_ROLE = "ADMIN";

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

    // =====================================================
    // USER LOGIN
    // =====================================================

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
                .claim("login_type", "NORMAL")
                .claim("roles", List.of(role))
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .keyId(KEY_ID)
                .build();

        String token = jwtEncoder
                .encode(
                        JwtEncoderParameters.from(header, claims)
                )
                .getTokenValue();

        logger.info("User authentication successful.");

        return new LoginResponse(
                token,
                user.getUsername(),
                role
        );
    }

    // =====================================================
    // LIST USERS - ADMIN ONLY
    // =====================================================

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> listUsers() {

        return userRepository.findAll()
                .stream()
                .map(user -> Map.<String, Object>of(
                        "id", user.getId(),
                        "username", user.getUsername(),
                        "fullName", user.getFullName() == null
                                ? ""
                                : user.getFullName(),
                        "role", user.getRole(),
                        "active", user.isActive()
                ))
                .toList();
    }

    // =====================================================
    // UPDATE USER ROLE - ADMIN ONLY
    // =====================================================

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public String updateUserRole(
            Long userId,
            String role) {

        validateUserId(userId);

        String normalizedRole = role == null
                ? ""
                : role.trim().toUpperCase(Locale.ROOT);

        if (!ALLOWED_ROLES.contains(normalizedRole)) {
            throw new IllegalArgumentException(
                    "Unsupported user role");
        }

        AuthUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User",
                                "id",
                                userId
                        ));

        String currentUsername = getAuthenticatedUsername();

        // Prevent administrator from changing their own role.
        if (isSameUsername(
                user.getUsername(),
                currentUsername)) {

            throw new AccessDeniedException(
                    "You cannot change your own role");
        }

        String currentRole = user.getRole() == null
                ? ""
                : user.getRole().trim().toUpperCase(Locale.ROOT);

        // Protect the last active administrator.
        if (user.isActive()
                && ADMIN_ROLE.equals(currentRole)
                && !ADMIN_ROLE.equals(normalizedRole)) {

            ensureAnotherActiveAdminExists();
        }

        user.setRole(normalizedRole);

        userRepository.save(user);

        logger.info("User role updated. User ID: {}", userId);

        return "User role updated successfully";
    }

    // =====================================================
    // UPDATE USER STATUS - ADMIN ONLY
    // =====================================================

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public String updateUserStatus(
            Long userId,
            boolean active) {

        validateUserId(userId);

        AuthUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User",
                                "id",
                                userId
                        ));

        String currentUsername = getAuthenticatedUsername();

        // Prevent administrator from deactivating their own account.
        if (!active
                && isSameUsername(
                        user.getUsername(),
                        currentUsername)) {

            throw new AccessDeniedException(
                    "You cannot deactivate your own account");
        }

        String role = user.getRole() == null
                ? ""
                : user.getRole().trim().toUpperCase(Locale.ROOT);

        // Protect the last active administrator.
        if (!active
                && user.isActive()
                && ADMIN_ROLE.equals(role)) {

            ensureAnotherActiveAdminExists();
        }

        user.setActive(active);

        userRepository.save(user);

        logger.info(
                "User account status updated. User ID: {}",
                userId
        );

        return active
                ? "User account activated successfully"
                : "User account deactivated successfully";
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public String approveAdmin(
            Long userId,
            String approvedBy) {

        validateUserId(userId);

        if (!StringUtils.hasText(approvedBy)) {
            throw new AccessDeniedException(
                    "Approving administrator identity is required");
        }

        AuthUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User",
                                "id",
                                userId
                        ));

        if (!ADMIN_ROLE.equalsIgnoreCase(user.getRole())) {
            throw new IllegalArgumentException(
                    "The selected user does not have the ADMIN role");
        }

        user.setActive(true);
        userRepository.save(user);

        logger.info("Administrator account approved. User ID: {}", userId);

        return "Administrator approved successfully";
    }

    // =====================================================
    // VALIDATION HELPERS
    // =====================================================

    private void validateUserId(Long userId) {

        if (userId == null || userId <= 0) {
            throw new IllegalArgumentException(
                    "Invalid user ID");
        }
    }

    // =====================================================
    // AUTHENTICATED USER HELPER
    // =====================================================

    private String getAuthenticatedUsername() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !StringUtils.hasText(authentication.getName())) {

            throw new AccessDeniedException(
                    "Authenticated administrator required");
        }

        return authentication.getName()
                .trim()
                .toLowerCase(Locale.ROOT);
    }

    private boolean isSameUsername(
            String firstUsername,
            String secondUsername) {

        if (!StringUtils.hasText(firstUsername)
                || !StringUtils.hasText(secondUsername)) {

            return false;
        }

        return firstUsername.trim().equalsIgnoreCase(
                secondUsername.trim());
    }

    // =====================================================
    // LAST ACTIVE ADMIN PROTECTION
    // =====================================================

    private void ensureAnotherActiveAdminExists() {

        long activeAdminCount =
                userRepository.countByRoleAndActiveTrue(
                        ADMIN_ROLE
                );

        if (activeAdminCount <= 1) {
            throw new IllegalStateException(
                    "Cannot remove or deactivate the last active administrator");
        }
    }
}
