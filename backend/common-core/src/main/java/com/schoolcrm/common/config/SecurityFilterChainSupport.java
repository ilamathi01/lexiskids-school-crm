package com.schoolcrm.common.config;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AuthorizeHttpRequestsConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

public final class SecurityFilterChainSupport {

    private SecurityFilterChainSupport() {}

    @FunctionalInterface
    public interface RouteCustomizer {
        void customize(
                AuthorizeHttpRequestsConfigurer<HttpSecurity>.AuthorizationManagerRequestMatcherRegistry auth);
    }

    public static SecurityFilterChain buildJwtFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter,
            ObjectProvider<AuthenticationEntryPointConfig> entryPointProvider,
            ObjectProvider<AccessDeniedHandlerConfig> deniedProvider,
            CorsConfigurationSource corsConfigurationSource,
            RouteCustomizer routeCustomizer) throws Exception {

        AuthenticationEntryPointConfig entryPoint = entryPointProvider.getIfAvailable();
        AccessDeniedHandlerConfig denied = deniedProvider.getIfAvailable();

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));

        if (entryPoint != null || denied != null) {
            http.exceptionHandling(exception -> {
                if (entryPoint != null) exception.authenticationEntryPoint(entryPoint);
                if (denied != null) exception.accessDeniedHandler(denied);
            });
        }

        http.authorizeHttpRequests(auth -> {
            auth.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll();
            auth.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll();
            auth.requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/info").permitAll();
            routeCustomizer.customize(auth);
            auth.anyRequest().denyAll();
        });

        http
            .oauth2ResourceServer(oauth2 -> oauth2.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)))
            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable());

        return http.build();
    }
}
