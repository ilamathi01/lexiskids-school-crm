
package com.schoolcrm.config;

import java.util.Arrays;
import java.util.List;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter
    ) throws Exception {

        http
            .cors(cors ->
                cors.configurationSource(corsConfigurationSource())
            )

            // Bearer-token authentication; no authentication cookies.
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                .dispatcherTypeMatchers(
                    DispatcherType.ERROR
                ).permitAll()

                .requestMatchers(
                    HttpMethod.OPTIONS,
                    "/**"
                ).permitAll()

                // Public authentication endpoints
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/login",
                    "/api/auth/register",
                    "/api/auth/forgot-password",
                    "/api/auth/reset-password",
                    "/api/auth/verify-otp"
                ).permitAll()

                // Admin-only endpoints
                .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")

                // Staff endpoints
                .requestMatchers("/api/staff/**")
                    .hasRole("ADMIN")

                // Financial operations
                .requestMatchers(
                    "/api/fees/**",
                    "/api/fee-payments/**",
                    "/api/expenses/**",
                    "/api/salaries/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                // Student read access
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/students/**"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Student creation and updates
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/students/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/students/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/students/**"
                ).hasRole("ADMIN")

                // Attendance
                .requestMatchers(
                    "/api/attendance/**"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Parent operations
                .requestMatchers(
                    "/api/parents/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                // Dashboard
                .requestMatchers(
                    "/api/dashboard/**"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Reports
                .requestMatchers(
                    "/api/reports/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                // Calendar
                .requestMatchers(
                    "/api/calendar/**"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // All remaining endpoints require authentication
                .anyRequest().authenticated()
            )

            .oauth2ResourceServer(oauth2 ->
                oauth2.jwt(jwt ->
                    jwt.jwtAuthenticationConverter(
                        jwtAuthenticationConverter
                    )
                )
            )

            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable());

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
                "CORS allowed origins must be configured."
            );
        }

        CorsConfiguration configuration =
            new CorsConfiguration();

        configuration.setAllowedOrigins(origins);

        configuration.setAllowedMethods(List.of(
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ));

        configuration.setAllowedHeaders(List.of(
            "Authorization",
            "Content-Type",
            "Accept"
        ));

        configuration.setExposedHeaders(List.of(
            "Authorization"
        ));

        configuration.setAllowCredentials(false);

        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
            "/**",
            configuration
        );

        return source;
    }
}
