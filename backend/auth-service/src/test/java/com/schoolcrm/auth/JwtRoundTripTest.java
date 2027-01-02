package com.schoolcrm.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.Base64;
import java.util.List;

import javax.crypto.SecretKey;

import com.schoolcrm.auth.config.JwtEncoderConfig;
import com.schoolcrm.common.config.JwtValidationConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.test.util.ReflectionTestUtils;

class JwtRoundTripTest {

    private JwtEncoder encoder;
    private JwtDecoder decoder;
    private JwtAuthenticationConverter authConverter;

    @BeforeEach
    void setUp() {
        String validSecret = Base64.getEncoder().encodeToString(new byte[32]);
        JwtValidationConfig validationConfig = new JwtValidationConfig();
        ReflectionTestUtils.setField(validationConfig, "jwtSecret", validSecret);

        SecretKey key = validationConfig.jwtSecretKey();
        this.encoder = new JwtEncoderConfig().jwtEncoder(key);
        this.decoder = validationConfig.jwtDecoder(key);
        this.authConverter = validationConfig.jwtAuthenticationConverter();
    }

    @Test
    void loginStyleTokenWithKeyIdCanBeSignedAndValidated() {
        // AuthService.login signs with a "kid" header; the encoder must find a matching key.
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(JwtValidationConfig.EXPECTED_ISSUER)
                .audience(List.of(JwtValidationConfig.EXPECTED_AUDIENCE))
                .issuedAt(now)
                .expiresAt(now.plusSeconds(300))
                .subject("admin@lexiskids.com")
                .claim("login_type", "NORMAL")
                .claim("roles", List.of("ADMIN"))
                .build();

        String token = encoder.encode(JwtEncoderParameters.from(
                        JwsHeader.with(MacAlgorithm.HS256).keyId(JwtEncoderConfig.KEY_ID).build(), claims))
                .getTokenValue();

        assertThat(decoder.decode(token).getSubject()).isEqualTo("admin@lexiskids.com");
    }

    @Test
    void issuedNormalJwtValidatesAcrossResourceServers() {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(JwtValidationConfig.EXPECTED_ISSUER)
                .audience(List.of(JwtValidationConfig.EXPECTED_AUDIENCE))
                .issuedAt(now)
                .expiresAt(now.plusSeconds(300))
                .subject("admin@lexiskids.com")
                .claim("login_type", "NORMAL")
                .claim("roles", List.of("ADMIN"))
                .build();

        String token = encoder.encode(
                JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();

        Jwt decoded = decoder.decode(token);
        AbstractAuthenticationToken auth = authConverter.convert(decoded);

        assertThat(auth).isNotNull();
        assertThat(auth.getName()).isEqualTo("admin@lexiskids.com");
        assertThat(auth.getAuthorities())
                .extracting(GrantedAuthority::getAuthority)
                .contains("ROLE_ADMIN");
    }

    @Test
    void rejectsWrongAudienceAndIgnoresNonNormalTokenRoles() {
        Instant now = Instant.now();
        JwtClaimsSet badAudience = JwtClaimsSet.builder()
                .issuer(JwtValidationConfig.EXPECTED_ISSUER)
                .audience(List.of("wrong-audience"))
                .issuedAt(now)
                .expiresAt(now.plusSeconds(300))
                .subject("user@lexiskids.com")
                .build();

        String badAudToken = encoder.encode(
                JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), badAudience))
                .getTokenValue();

        assertThatThrownBy(() -> decoder.decode(badAudToken))
                .isInstanceOf(JwtException.class);

        JwtClaimsSet nonNormal = JwtClaimsSet.builder()
                .issuer(JwtValidationConfig.EXPECTED_ISSUER)
                .audience(List.of(JwtValidationConfig.EXPECTED_AUDIENCE))
                .issuedAt(now)
                .expiresAt(now.plusSeconds(300))
                .subject("pending@lexiskids.com")
                .claim("login_type", "PASSWORD_CHANGE_REQUIRED")
                .claim("roles", List.of("ADMIN"))
                .build();

        Jwt decoded = decoder.decode(encoder.encode(
                JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), nonNormal))
                .getTokenValue());
        AbstractAuthenticationToken auth = authConverter.convert(decoded);

        assertThat(auth).isNotNull();
        assertThat(auth.getAuthorities())
                .extracting(GrantedAuthority::getAuthority)
                .noneMatch(authority -> authority.startsWith("ROLE_"));
    }
}
