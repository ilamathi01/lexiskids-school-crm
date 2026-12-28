
package com.schoolcrm.config;

import java.util.List;

import jakarta.servlet.DispatcherType;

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

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter
    ) throws Exception {

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/", "/api/public/health").permitAll()

                .requestMatchers(HttpMethod.POST,
                    "/api/auth/login",
                    "/api/auth/register",
                    "/api/auth/verify-otp",
                    "/api/auth/forgot-password",
                    "/api/auth/verify-reset-otp",
                    "/api/auth/reset-password"
                ).permitAll()

                // Role-specific API access.
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/teacher/**").hasAnyRole("ADMIN", "TEACHER")
                .requestMatchers("/api/office/**").hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(HttpMethod.GET, "/api/dashboard/summary")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                .requestMatchers(HttpMethod.GET,
                    "/api/students/**",
                    "/api/attendance/**"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                .requestMatchers(HttpMethod.POST, "/api/attendance/class-register")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                .requestMatchers(HttpMethod.POST, "/api/students/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(HttpMethod.PUT, "/api/students/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(HttpMethod.PATCH, "/api/students/*/archive")
                    .hasRole("ADMIN")

                .requestMatchers(HttpMethod.DELETE, "/api/students/**")
                    .hasRole("ADMIN")

                .requestMatchers(HttpMethod.PUT, "/api/attendance/**")
                    .hasRole("ADMIN")

                .requestMatchers(HttpMethod.DELETE, "/api/attendance/**")
                    .hasRole("ADMIN")

                .requestMatchers("/api/parents/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(
                    "/api/fees/**",
                    "/api/fee-payments/**",
                    "/api/daycare/**"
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

                // Calendar access.
                .requestMatchers(HttpMethod.GET, "/api/calendar/**")
                    .hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Attendance reports can be viewed by teachers.
                .requestMatchers(HttpMethod.GET,
                    "/api/reports/attendance",
                    "/api/reports/attendance/summary"
                ).hasAnyRole("ADMIN", "TEACHER", "OFFICE")

                // Financial reports are restricted.
                .requestMatchers(HttpMethod.GET, "/api/reports/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(HttpMethod.POST, "/api/calendar/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(HttpMethod.PUT, "/api/calendar/**")
                    .hasAnyRole("ADMIN", "OFFICE")

                .requestMatchers(HttpMethod.DELETE, "/api/calendar/**")
                    .hasRole("ADMIN")

                .requestMatchers(HttpMethod.GET, "/api/tuition/programs")
                    .hasAnyRole("ADMIN", "OFFICE", "TEACHER")

                .anyRequest().hasAnyRole("ADMIN", "TEACHER", "OFFICE")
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

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOriginPatterns(List.of(
            "http://localhost:*",
            "http://127.0.0.1:*",
            "https://*.duckdns.org",
            "https://lexiskidscrm.duckdns.org"
        ));

        configuration.setAllowedMethods(List.of(
            "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));

        configuration.setAllowedHeaders(List.of(
            "Authorization", "Content-Type"
        ));

        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
