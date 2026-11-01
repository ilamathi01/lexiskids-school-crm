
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

    private static final String KEY_ID = "school-crm-hs256";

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
        this.demoEnabled = demoEnabled;
        this.demoUsername = demoUsername;
        this.demoPassword = demoPassword;
        this.expirationMs = expirationMs;

        if (demoEnabled &&
                (!StringUtils.hasText(demoUsername)
                || !StringUtils.hasText(demoPassword))) {
            throw new IllegalStateException(
                    "Demo credentials must be configured when demo mode is enabled");
        }
    }

    public LoginResponse login(LoginRequest request) {

        if (!demoEnabled) {
            throw new BadCredentialsException(
                    "Local Demo login is unavailable");
        }

        boolean usernameMatches = MessageDigest.isEqual(
                demoUsername.getBytes(StandardCharsets.UTF_8),
                request.getUsername().trim()
                        .getBytes(StandardCharsets.UTF_8));

        boolean passwordMatches = MessageDigest.isEqual(
                demoPassword.getBytes(StandardCharsets.UTF_8),
                request.getPassword().getBytes(StandardCharsets.UTF_8));

        if (!usernameMatches || !passwordMatches) {
            throw new BadCredentialsException(
                    "Invalid username or password");
        }

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("school-crm")
                .subject("local-demo")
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
                "local-demo",
                "DEMO");
    }
}
