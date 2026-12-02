package com.schoolcrm.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.jwt.JwtEncoder;

import com.schoolcrm.dto.LoginRequest;

class DemoAuthServiceTest {

    @Test
    void demoIsDisabledByDefault() {
        DemoAuthService service = new DemoAuthService(
                mock(JwtEncoder.class),
                false,
                "",
                "",
                3_600_000);

        assertFalse(service.isEnabled());

        LoginRequest request = new LoginRequest();
        request.setUsername("demo-user");
        request.setPassword("demo-password");
        assertThrows(BadCredentialsException.class, () -> service.login(request));
    }

    @Test
    void demoRequiresSeparateCredentialsWhenEnabled() {
        assertThrows(
                IllegalStateException.class,
                () -> new DemoAuthService(
                        mock(JwtEncoder.class),
                        true,
                        "",
                        "",
                        3_600_000));
    }

    @Test
    void demoCanBeEnabledWithDedicatedCredentials() {
        DemoAuthService service = new DemoAuthService(
                mock(JwtEncoder.class),
                true,
                "isolated-demo-user",
                "isolated-demo-password",
                3_600_000);

        assertTrue(service.isEnabled());
    }
}
