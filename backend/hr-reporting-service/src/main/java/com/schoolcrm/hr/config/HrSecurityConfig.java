package com.schoolcrm.hr.config;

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
public class HrSecurityConfig {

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
                        .requestMatchers("/api/staff/**", "/api/staff-attendance/**", "/api/salaries/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/dashboard/summary").hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                        .requestMatchers(HttpMethod.GET, "/api/reports/attendance/**", "/api/reports/events")
                        .hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                        .requestMatchers(HttpMethod.GET, "/api/reports/**").hasAnyRole("ADMIN", "OFFICE")
                        .requestMatchers(HttpMethod.POST, "/internal/reports/events/publish").hasAnyRole("ADMIN", "TEACHER", "OFFICE"));
    }
}
