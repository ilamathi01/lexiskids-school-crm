package com.schoolcrm.auth.config;

import com.schoolcrm.common.config.AccessDeniedHandlerConfig;
import com.schoolcrm.common.config.AuthenticationEntryPointConfig;
import com.schoolcrm.common.config.SecurityFilterChainSupport;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class AuthSecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter,
            ObjectProvider<AuthenticationEntryPointConfig> entryPointProvider,
            ObjectProvider<AccessDeniedHandlerConfig> deniedProvider,
            CorsConfigurationSource corsConfigurationSource) throws Exception {
        return SecurityFilterChainSupport.buildJwtFilterChain(
                http,
                jwtAuthenticationConverter,
                entryPointProvider,
                deniedProvider,
                corsConfigurationSource,
                auth -> auth
                        .requestMatchers(HttpMethod.GET, "/", "/api/public/health").permitAll()
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/login",
                                "/api/auth/register",
                                "/api/auth/verify-otp",
                                "/api/auth/forgot-password",
                                "/api/auth/verify-reset-otp",
                                "/api/auth/reset-password").permitAll()
                        .requestMatchers("/api/admin/**", "/api/users/**").hasRole("ADMIN"));
    }
}
