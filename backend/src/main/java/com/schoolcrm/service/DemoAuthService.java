
package com.schoolcrm.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.schoolcrm.dto.LoginRequest;
import com.schoolcrm.dto.LoginResponse;

@Service
public class DemoAuthService {

    private static final System.Logger LOGGER = System.getLogger(DemoAuthService.class.getName());
    private static final String KEY_ID = "school-crm-hs256";
    private static final String ISSUER = "school-crm";
    private static final String DEMO_SUBJECT = "local-demo";

    private final JwtEncoder jwtEncoder;
    private final boolean demoEnabled;
    private final String demoUsername;
    private final String demoPassword;
    private final long expirationMs;

    public DemoAuthService(
            JwtEncoder jwtEncoder,
            @Value("${app.demo.enabled:false}") boolean demoEnabled,
            @Value("${app.demo.username:}") String demoUsername,
            @Value("${app.demo.password:}") String demoPassword,
            @Value("${app.jwt.expiration-ms:3600000}") long expirationMs) {

        this.jwtEncoder = jwtEncoder;
        this.demoUsername = demoUsername == null ? "" : demoUsername.trim();
        this.demoPassword = demoPassword == null ? "" : demoPassword;
        this.demoEnabled = demoEnabled
                && StringUtils.hasText(this.demoUsername)
                && StringUtils.hasText(this.demoPassword);
        this.expirationMs = expirationMs;

        if (expirationMs <= 0) {
            throw new IllegalStateException(
                    "JWT expiration must be greater than zero");
        }

        if (demoEnabled && !this.demoEnabled) {
            LOGGER.log(
                    System.Logger.Level.WARNING,
                    "Local Demo is disabled because dedicated demo credentials are not configured.");
        }
    }

    public boolean isEnabled() {
        return demoEnabled;
    }

    public LoginResponse login(LoginRequest request) {

        if (!demoEnabled) {
            throw new BadCredentialsException(
                    "Local Demo login is unavailable");
        }

        if (request == null
                || !StringUtils.hasText(request.getUsername())
                || !StringUtils.hasText(request.getPassword())) {
            throw new BadCredentialsException(
                    "Invalid username or password");
        }

        String submittedUsername = request.getUsername().trim();
        String submittedPassword = request.getPassword();

        boolean usernameMatches = MessageDigest.isEqual(
                demoUsername.getBytes(StandardCharsets.UTF_8),
                submittedUsername.getBytes(StandardCharsets.UTF_8));

        boolean passwordMatches = MessageDigest.isEqual(
                demoPassword.getBytes(StandardCharsets.UTF_8),
                submittedPassword.getBytes(StandardCharsets.UTF_8));

        if (!usernameMatches || !passwordMatches) {
            throw new BadCredentialsException(
                    "Invalid username or password");
        }

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(DEMO_SUBJECT)
                .issuedAt(now)
                .expiresAt(now.plusMillis(expirationMs))
                .claim("roles", List.of("DEMO"))
                .claim("login_type", "DEMO")
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .keyId(KEY_ID)
                .build();

        String token = jwtEncoder
                .encode(JwtEncoderParameters.from(header, claims))
                .getTokenValue();

        return new LoginResponse(
                token,
                DEMO_SUBJECT,
                "DEMO");
    }
}
