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

    private final List<String> allowedOrigins;

    public SecurityConfig(
            @Value("${app.cors.allowed-origins}") String allowedOrigins
    ) {
        this.allowedOrigins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .distinct()
                .toList();

        if (this.allowedOrigins.isEmpty()) {
            throw new IllegalStateException(
                    "APP_CORS_ALLOWED_ORIGINS must be configured"
            );
        }

        if (this.allowedOrigins.contains("*")) {
            throw new IllegalStateException(
                    "Wildcard CORS origins are not permitted"
            );
        }
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter,
            AuthenticationEntryPointConfig authenticationEntryPoint,
            AccessDeniedHandlerConfig accessDeniedHandler,
            CorsConfigurationSource corsConfigurationSource
    ) throws Exception {

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource))

            // JWT is sent through Authorization header, not cookies.
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session -> session
                    .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .exceptionHandling(exception -> exception
                    .authenticationEntryPoint(authenticationEntryPoint)
                    .accessDeniedHandler(accessDeniedHandler)
            )

            .authorizeHttpRequests(auth -> auth

                    // Public login endpoint.
                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/auth/login"
                    ).permitAll()

                    // Health check.
                    .requestMatchers(
                            HttpMethod.GET,
                            "/actuator/health"
                    ).permitAll()

                    // Admin-only endpoints.
                    .requestMatchers(
                            "/api/admin/**",
                            "/api/users/**",
                            "/api/settings/**"
                    ).hasRole("ADMIN")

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

                    // Unknown endpoints are denied by default.
                    .anyRequest().denyAll()
            )

            .oauth2ResourceServer(oauth2 -> oauth2
                    .jwt(jwt -> jwt
                            .jwtAuthenticationConverter(
                                    jwtAuthenticationConverter
                            )
                    )
            );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(allowedOrigins);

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
