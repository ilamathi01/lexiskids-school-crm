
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

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter
    ) throws Exception {

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))

            // Safe only while authentication uses bearer tokens,
            // not automatically attached authentication cookies.
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .authorizeHttpRequests(auth -> auth

                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()

                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                .requestMatchers(
                    HttpMethod.GET,
                    "/",
                    "/api/public/health"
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

                // Admin-only APIs
                .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")

                // Teacher APIs
                .requestMatchers("/api/teacher/**")
                    .hasAnyRole("ADMIN", "TEACHER")

                // Office APIs
                .requestMatchers("/api/office/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                // Dashboard
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/dashboard/summary"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Student and attendance read access
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/students/**",
                    "/api/attendance/**"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/attendance/class-register"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Student write access
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/students/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/students/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(
                    HttpMethod.PATCH,
                    "/api/students/*/archive"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/students/**"
                ).hasRole("ADMIN")

                // Attendance modifications
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/attendance/**"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/attendance/**"
                ).hasRole("ADMIN")

                // Parent APIs
                .requestMatchers("/api/parents/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                // Financial and operational APIs
                .requestMatchers(
                    "/api/fees/**",
                    "/api/fee-payments/**",
                    "/api/daycare/**",
                    "/api/service-payments/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(
                    "/api/expenses/**",
                    "/api/staff/**",
                    "/api/salaries/**"
                ).hasRole("ADMIN")

                .requestMatchers(
                    "/api/enquiries/**",
                    "/api/messages/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                // Calendar read access
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/calendar/**"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Attendance reports
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/reports/events",
                    "/api/reports/attendance",
                    "/api/reports/attendance/summary"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Other reports are restricted
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/reports/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                // Calendar modifications
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/calendar/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/calendar/**"
                ).hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/calendar/**"
                ).hasRole("ADMIN")

                // Tuition programs
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/tuition/programs"
                ).hasAnyRole("ADMIN", "OFFICE", "TEACHER")

                // Default: authenticated operational roles only
                .anyRequest()
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")
            )

            .oauth2ResourceServer(oauth2 ->
                oauth2.jwt(jwt ->
                    jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)
                )
            )

            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable());

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        List<String> origins = Arrays.stream(allowedOrigins.split(","))
            .map(String::trim)
            .filter(origin -> !origin.isEmpty())
            .toList();

        if (origins.isEmpty()) {
            throw new IllegalStateException(
                "At least one CORS origin must be configured."
            );
        }

        CorsConfiguration configuration = new CorsConfiguration();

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
            "Content-Type"
        ));

        configuration.setExposedHeaders(List.of(
            "Authorization"
        ));

        configuration.setAllowCredentials(false);

        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
