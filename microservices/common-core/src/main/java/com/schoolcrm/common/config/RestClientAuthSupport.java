package com.schoolcrm.common.config;

import org.springframework.http.HttpHeaders;
import org.springframework.web.client.RestClient;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

public final class RestClientAuthSupport {

    private RestClientAuthSupport() {}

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
