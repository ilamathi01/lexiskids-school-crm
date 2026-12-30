package com.schoolcrm.academic.config;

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
public class AcademicSecurityConfig {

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
                        .requestMatchers(HttpMethod.GET, "/api/students/**").hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                        .requestMatchers(HttpMethod.POST, "/api/students/**").hasAnyRole("ADMIN", "OFFICE")
                        .requestMatchers(HttpMethod.PUT, "/api/students/**").hasAnyRole("ADMIN", "OFFICE")
                        .requestMatchers(HttpMethod.PATCH, "/api/students/*/archive").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/students/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/attendance/**").hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                        .requestMatchers(HttpMethod.POST, "/api/attendance/**").hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                        .requestMatchers(HttpMethod.PUT, "/api/attendance/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/attendance/**").hasRole("ADMIN")
                        .requestMatchers("/api/parents/**", "/api/enquiries/**", "/api/messages/**").hasAnyRole("ADMIN", "OFFICE")
                        .requestMatchers(HttpMethod.GET, "/api/calendar/**").hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                        .requestMatchers(HttpMethod.POST, "/api/calendar/**").hasAnyRole("ADMIN", "OFFICE")
                        .requestMatchers(HttpMethod.PUT, "/api/calendar/**").hasAnyRole("ADMIN", "OFFICE")
                        .requestMatchers(HttpMethod.DELETE, "/api/calendar/**").hasRole("ADMIN")
                        .requestMatchers("/internal/academic/**").hasAnyRole("ADMIN", "TEACHER", "OFFICE"));
    }
}
