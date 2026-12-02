package com.schoolcrm.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;

class JwtConfigTest {

    private final JwtAuthenticationConverter converter =
            new JwtConfig().jwtAuthenticationConverter();

    @Test
    void rejectsTokensIssuedForRemovedDemoLogin() {
        Jwt token = Jwt.withTokenValue("demo-token")
                .header("alg", "none")
                .subject("demo")
                .claim("login_type", "DEMO")
                .claim("roles", List.of("DEMO"))
                .build();

        assertFalse(
                converter.convert(token).getAuthorities().stream()
                        .anyMatch(authority -> authority.getAuthority().startsWith("ROLE_")));
    }

    @Test
    void keepsNormalRegisteredRoles() {
        Jwt token = Jwt.withTokenValue("registered-token")
                .header("alg", "none")
                .subject("admin")
                .claim("login_type", "NORMAL")
                .claim("roles", List.of("ADMIN"))
                .build();

        assertEquals(
                "ROLE_ADMIN",
                converter.convert(token).getAuthorities().stream()
                        .map(authority -> authority.getAuthority())
                        .filter(authority -> authority.startsWith("ROLE_"))
                        .findFirst()
                        .orElseThrow());
    }

    @Test
    void ignoresRolesOutsideTheRegisteredRoleSet() {
        Jwt token = Jwt.withTokenValue("unknown-role-token")
                .header("alg", "none")
                .subject("unknown")
                .claim("login_type", "NORMAL")
                .claim("roles", List.of("DEMO"))
                .build();

        assertFalse(
                converter.convert(token).getAuthorities().stream()
                        .anyMatch(authority -> authority.getAuthority().startsWith("ROLE_")));
    }
}
