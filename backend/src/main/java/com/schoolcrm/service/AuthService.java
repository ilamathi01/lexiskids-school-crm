
package com.schoolcrm.service;

import java.time.Instant;
import java.util.List;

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

import com.schoolcrm.dto.LoginRequest;
import com.schoolcrm.dto.LoginResponse;
import com.schoolcrm.entity.AuthUser;
import com.schoolcrm.repository.AuthUserRepository;

@Service
public class AuthService {

    private static final Logger logger =
            LoggerFactory.getLogger(AuthService.class);

    private static final String KEY_ID = "school-crm-hs256";

    private final AuthUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;

    @Value("${app.jwt.expiration-ms}")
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

        String username = request.getUsername() == null
                ? ""
                : request.getUsername().trim();

        AuthUser user = userRepository.findByUsername(username)
                .filter(AuthUser::isActive)
                .orElseThrow(() -> {
                    logger.warn(
                            "Login rejected: user not found or inactive");
                    return new BadCredentialsException(
                            "Invalid username or password");
                });

        logger.info("Login user found: {}", user.getUsername());
        logger.info("Login account active: {}", user.isActive());

        logger.info("Stored password hash exists: {}",
                user.getPasswordHash() != null);

        boolean passwordMatches = passwordEncoder.matches(
                request.getPassword(),
                user.getPasswordHash());

        logger.info(
                "Password verification result: {}",
                passwordMatches);

        if (!passwordMatches) {
            throw new BadCredentialsException(
                    "Invalid username or password");
        }

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("school-crm")
                .subject(user.getUsername())
                .issuedAt(now)
                .expiresAt(now.plusMillis(expirationMs))
                .claim("roles", List.of(user.getRole()))
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .keyId(KEY_ID)
                .build();

        String token = jwtEncoder
                .encode(JwtEncoderParameters.from(header, claims))
                .getTokenValue();

        logger.info(
                "JWT generated successfully for user: {}",
                user.getUsername());

        return new LoginResponse(
                token,
                user.getUsername(),
                user.getRole());
    }

    @Transactional
    public String approveAdmin(Long userId, String approvedBy) {

        AuthUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User not found: " + userId));

        if (!"ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new IllegalArgumentException(
                    "The selected user does not have the ADMIN role");
        }

        if (user.getUsername().equalsIgnoreCase(approvedBy)) {
            throw new AccessDeniedException(
                    "An administrator cannot approve their own account");
        }

        if (user.isActive()) {
            return "Admin account is already approved";
        }

        user.setActive(true);
        userRepository.save(user);

        logger.info(
                "Admin account {} approved by {}",
                user.getUsername(),
                approvedBy);

        return "Admin account approved successfully";
    }
}
