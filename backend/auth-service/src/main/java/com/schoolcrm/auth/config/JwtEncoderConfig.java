package com.schoolcrm.auth.config;

import javax.crypto.SecretKey;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.KeyUse;
import com.nimbusds.jose.jwk.OctetSequenceKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.proc.SecurityContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

@Configuration
public class JwtEncoderConfig {

    /** Must match the "kid" header AuthService puts on every token. */
    public static final String KEY_ID = "school-crm-hs256";

    @Bean
    public JwtEncoder jwtEncoder(SecretKey jwtSecretKey) {
        // The JWK needs the same key ID and algorithm as the JWS header;
        // a bare ImmutableSecret has no kid, so signing fails with
        // "Failed to select a JWK signing key" and every login returns 500.
        OctetSequenceKey signingKey = new OctetSequenceKey.Builder(jwtSecretKey)
                .keyUse(KeyUse.SIGNATURE)
                .algorithm(JWSAlgorithm.HS256)
                .keyID(KEY_ID)
                .build();
        return new NimbusJwtEncoder(new ImmutableJWKSet<SecurityContext>(new JWKSet(signingKey)));
    }
}
