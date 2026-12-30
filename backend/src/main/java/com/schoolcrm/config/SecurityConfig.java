package com.schoolcrm.config;

import java.util.Arrays;
import java.util.List;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.ObjectProvider;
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
            @Value("${app.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173,https://lexiskidscrm.duckdns.org}")
            String allowedOrigins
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
            ObjectProvider<AuthenticationEntryPointConfig> authenticationEntryPointProvider,
            ObjectProvider<AccessDeniedHandlerConfig> accessDeniedHandlerProvider,
            CorsConfigurationSource corsConfigurationSource
    ) throws Exception {

        AuthenticationEntryPointConfig authenticationEntryPoint =
                authenticationEntryPointProvider.getIfAvailable();
        AccessDeniedHandlerConfig accessDeniedHandler =
                accessDeniedHandlerProvider.getIfAvailable();

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource))

            // JWT is sent through Authorization header, not cookies.
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session -> session
                    .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            );

        if (authenticationEntryPoint != null || accessDeniedHandler != null) {
            http.exceptionHandling(exception -> {
                if (authenticationEntryPoint != null) {
                    exception.authenticationEntryPoint(authenticationEntryPoint);
                }
                if (accessDeniedHandler != null) {
                    exception.accessDeniedHandler(accessDeniedHandler);
                }
            });
        }

        http
            .authorizeHttpRequests(auth -> auth
                    .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                    .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                    // Public health and authentication endpoints.
                    .requestMatchers(
                            HttpMethod.GET,
                            "/",
                            "/api/public/health",
                            "/actuator/health"
                    ).permitAll()
                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/auth/login",
                            "/api/auth/register",
                            "/api/auth/verify-otp",
                            "/api/auth/forgot-password",
                            "/api/auth/verify-reset-otp",
                            "/api/auth/reset-password"
                    ).permitAll()

                    // Admin-only endpoints.
                    .requestMatchers(
                            "/api/admin/**",
                            "/api/users/**",
                            "/api/settings/**"
                    ).hasRole("ADMIN")
                    .requestMatchers("/api/teacher/**").hasAnyRole("ADMIN", "TEACHER")
                    .requestMatchers("/api/office/**").hasAnyRole("ADMIN", "OFFICE")

                    // Dashboard summary (controller filters fields by role).
                    .requestMatchers(HttpMethod.GET, "/api/dashboard/summary")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                    // Students & documents.
                    .requestMatchers(HttpMethod.GET, "/api/students/**")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                    .requestMatchers(HttpMethod.POST, "/api/students/**")
                    .hasAnyRole("ADMIN", "OFFICE")
                    .requestMatchers(HttpMethod.PUT, "/api/students/**")
                    .hasAnyRole("ADMIN", "OFFICE")
                    .requestMatchers(HttpMethod.PATCH, "/api/students/*/archive")
                    .hasRole("ADMIN")
                    .requestMatchers(HttpMethod.DELETE, "/api/students/**")
                    .hasRole("ADMIN")

                    // Student attendance.
                    .requestMatchers(HttpMethod.GET, "/api/attendance/**")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                    .requestMatchers(HttpMethod.POST, "/api/attendance/**")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                    .requestMatchers(HttpMethod.PUT, "/api/attendance/**")
                    .hasRole("ADMIN")
                    .requestMatchers(HttpMethod.DELETE, "/api/attendance/**")
                    .hasRole("ADMIN")

                    // Parents.
                    .requestMatchers("/api/parents/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                    // Fees, fee payments, service payments & daycare.
                    .requestMatchers(
                            "/api/fees/**",
                            "/api/fee-payments/**",
                            "/api/service-payments/**",
                            "/api/daycare/**"
                    ).hasAnyRole("ADMIN", "OFFICE")

                    // Expenses, staff profiles, payslips, private files & salaries.
                    .requestMatchers(
                            "/api/expenses/**",
                            "/api/staff/**",
                            "/api/salaries/**",
                            "/api/staff-attendance/**"
                    ).hasRole("ADMIN")

                    // Enquiries & messages.
                    .requestMatchers("/api/enquiries/**", "/api/messages/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                    // Calendar.
                    .requestMatchers(HttpMethod.GET, "/api/calendar/**")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                    .requestMatchers(HttpMethod.POST, "/api/calendar/**")
                    .hasAnyRole("ADMIN", "OFFICE")
                    .requestMatchers(HttpMethod.PUT, "/api/calendar/**")
                    .hasAnyRole("ADMIN", "OFFICE")
                    .requestMatchers(HttpMethod.DELETE, "/api/calendar/**")
                    .hasRole("ADMIN")

                    // Reports & SSE report events.
                    .requestMatchers(HttpMethod.GET, "/api/reports/attendance/**", "/api/reports/events")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                    .requestMatchers(HttpMethod.GET, "/api/reports/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                    // Tuition programs.
                    .requestMatchers(HttpMethod.GET, "/api/tuition/programs")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")
                    .requestMatchers("/api/tuition/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                    // Unknown endpoints are denied by default.
                    .anyRequest().denyAll()
            )

            .oauth2ResourceServer(oauth2 -> oauth2
                    .jwt(jwt -> jwt
                            .jwtAuthenticationConverter(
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

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOriginPatterns(allowedOrigins);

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
