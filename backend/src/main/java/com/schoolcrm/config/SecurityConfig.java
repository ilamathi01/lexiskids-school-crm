
package com.schoolcrm.config;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter,
            AuthenticationEntryPointConfig authenticationEntryPoint,
            AccessDeniedHandlerConfig accessDeniedHandler
    ) throws Exception {

        http
            .cors(cors -> cors.configurationSource(
                corsConfigurationSource()
            ))

            // API uses Authorization: Bearer <JWT>, not cookie authentication.
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .exceptionHandling(exception -> exception
                .authenticationEntryPoint(authenticationEntryPoint)
                .accessDeniedHandler(accessDeniedHandler)
            )

            .authorizeHttpRequests(auth -> auth

                // Public login endpoint only.
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/login"
                ).permitAll()

                // Health endpoint.
                .requestMatchers(
                    HttpMethod.GET,
                    "/actuator/health"
                ).permitAll()

                // Administrator-only APIs.
                .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")

                .requestMatchers("/api/users/**")
                    .hasRole("ADMIN")

                .requestMatchers("/api/settings/**")
                    .hasRole("ADMIN")

                // Reports.
                .requestMatchers("/api/reports/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                // Students.
                .requestMatchers("/api/students/**")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Teachers.
                .requestMatchers("/api/teachers/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                // Parents.
                .requestMatchers("/api/parents/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                // Attendance.
                .requestMatchers("/api/attendance/**")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Fees.
                .requestMatchers("/api/fees/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                // Calendar.
                .requestMatchers("/api/calendar/**")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // All remaining endpoints require authentication.
                .anyRequest().authenticated()
            )

            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt
                    .jwtAuthenticationConverter(jwtAuthenticationConverter)
                )
            );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        List<String> origins = Arrays.stream(
                allowedOrigins.split(",")
            )
            .map(String::trim)
            .filter(origin -> !origin.isEmpty())
            .toList();

        if (origins.isEmpty()) {
            throw new IllegalStateException(
                "APP_CORS_ALLOWED_ORIGINS must be configured"
            );
        }

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(origins);

        configuration.setAllowedMethods(
            List.of(
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "OPTIONS"
            )
        );

        configuration.setAllowedHeaders(
            List.of(
                "Authorization",
                "Content-Type",
                "Accept",
                "Origin"
            )
        );

        configuration.setExposedHeaders(
            List.of("Authorization")
        );

        configuration.setAllowCredentials(false);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
