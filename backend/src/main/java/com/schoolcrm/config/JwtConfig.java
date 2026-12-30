
package com.schoolcrm.config;

import java.util.Base64;
import java.util.List;
import java.util.Locale;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;

import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;

@Configuration
public class JwtConfig {

    private static final String EXPECTED_ISSUER =
            "school-crm";

    private static final String EXPECTED_AUDIENCE =
            "school-crm-api";

    private static final String JWT_ALGORITHM =
            "HmacSHA256";

    private static final int MINIMUM_SECRET_BYTES = 32;

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    // =====================================================
    // JWT SECRET KEY
    // =====================================================

    @Bean
    public SecretKey jwtSecretKey() {

        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET must be configured"
            );
        }

        final byte[] decodedSecret;

        try {
            decodedSecret = Base64.getDecoder().decode(jwtSecret);
        } catch (IllegalArgumentException exception) {

            throw new IllegalStateException(
                    "JWT_SECRET must be a valid Base64-encoded value",
                    exception
            );
        }

        if (decodedSecret.length < MINIMUM_SECRET_BYTES) {
            throw new IllegalStateException(
                    "JWT_SECRET must contain at least 32 random bytes"
            );
        }

        return new SecretKeySpec(
                decodedSecret,
                JWT_ALGORITHM
        );
    }

    // =====================================================
    // JWT ENCODER
    // =====================================================

    @Bean
    public JwtEncoder jwtEncoder(SecretKey jwtSecretKey) {

        return new NimbusJwtEncoder(
                new ImmutableSecret<>(jwtSecretKey)
        );
    }

    // =====================================================
    // JWT DECODER
    // =====================================================

    @Bean
    public JwtDecoder jwtDecoder(SecretKey jwtSecretKey) {

        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withSecretKey(jwtSecretKey)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();

        OAuth2TokenValidator<Jwt> issuerValidator =
                new JwtIssuerValidator(EXPECTED_ISSUER);

        OAuth2TokenValidator<Jwt> audienceValidator = jwt -> {

            List<String> audiences = jwt.getAudience();

            if (audiences != null
                    && audiences.contains(EXPECTED_AUDIENCE)) {

                return OAuth2TokenValidatorResult.success();
            }

            OAuth2Error error = new OAuth2Error(
                    "invalid_token",
                    "Invalid JWT audience",
                    null
            );

            return OAuth2TokenValidatorResult.failure(error);
        };

        OAuth2TokenValidator<Jwt> timestampValidator =
                new JwtTimestampValidator();

        OAuth2TokenValidator<Jwt> combinedValidator = jwt -> {

            OAuth2TokenValidatorResult issuerResult =
                    issuerValidator.validate(jwt);

            if (issuerResult.hasErrors()) {
                return issuerResult;
            }

            OAuth2TokenValidatorResult audienceResult =
                    audienceValidator.validate(jwt);

            if (audienceResult.hasErrors()) {
                return audienceResult;
            }

            return timestampValidator.validate(jwt);
        };

        decoder.setJwtValidator(combinedValidator);

        return decoder;
    }

    // =====================================================
    // JWT ROLE CONVERTER
    // =====================================================

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtAuthenticationConverter authenticationConverter =
                new JwtAuthenticationConverter();

        authenticationConverter.setJwtGrantedAuthoritiesConverter(jwt -> {

            String loginType = jwt.getClaimAsString("login_type");

            if (!"NORMAL".equals(loginType)) {
                return List.of();
            }

            List<String> roles = jwt.getClaimAsStringList("roles");

            if (roles == null || roles.isEmpty()) {
                return List.of();
            }

            return roles.stream()
                    .filter(role -> role != null)
                    .map(role -> role.trim().toUpperCase(Locale.ROOT))
                    .filter(role -> List.of("ADMIN", "TEACHER", "OFFICE").contains(role))
                    .map(role -> (org.springframework.security.core.GrantedAuthority)
                            new SimpleGrantedAuthority("ROLE_" + role))
                    .toList();
        });

        return authenticationConverter;
    }
}
