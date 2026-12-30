package com.schoolcrm.common.config;

import java.net.http.HttpClient;
import java.time.Duration;

import org.springframework.http.HttpHeaders;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

public final class RestClientAuthSupport {

    private RestClientAuthSupport() {}

    public static RestClient createPooledClient() {
        return createPooledClient(3, 10);
    }

    public static RestClient createPooledClient(int connectTimeoutSeconds, int readTimeoutSeconds) {
        HttpClient httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(connectTimeoutSeconds))
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(readTimeoutSeconds));
        return RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    public static String currentAuthorizationHeader() {
        RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
        if (attrs instanceof ServletRequestAttributes servletAttrs) {
            return servletAttrs.getRequest().getHeader(HttpHeaders.AUTHORIZATION);
        }
        return null;
    }

    public static <T> T getWithBearer(RestClient restClient, String uri, Class<T> responseType) {
        var spec = restClient.get().uri(uri);
        String auth = currentAuthorizationHeader();
        if (auth != null && !auth.isBlank()) {
            spec = spec.header(HttpHeaders.AUTHORIZATION, auth);
        }
        return spec.retrieve().body(responseType);
    }
}
