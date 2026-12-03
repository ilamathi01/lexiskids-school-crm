package com.schoolcrm.client;

import com.schoolcrm.exception.DownstreamUnavailableException;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Reads student data owned by student-service; other services must not query its tables. */
@Component
public class StudentClient {

    private final RestClient http;

    public StudentClient(@Value("${app.services.student-url:http://student-service:8080}") String baseUrl) {
        this.http = ServiceHttp.client(baseUrl);
    }

    public void requireStudent(Long studentId) {
        try {
            http.get().uri("/api/students/{id}", studentId)
                    .header(HttpHeaders.AUTHORIZATION, ServiceHttp.callerAuthorization())
                    .retrieve().toBodilessEntity();
        } catch (HttpClientErrorException.NotFound e) {
            throw new IllegalArgumentException("Student not found: " + studentId);
        } catch (RestClientException e) {
            throw new DownstreamUnavailableException("student-service", e);
        }
    }

    public long count() {
        try {
            Map<?, ?> body = http.get().uri("/api/students/count")
                    .header(HttpHeaders.AUTHORIZATION, ServiceHttp.callerAuthorization())
                    .retrieve().body(Map.class);
            return body == null ? 0 : ((Number) body.get("count")).longValue();
        } catch (RestClientException e) {
            throw new DownstreamUnavailableException("student-service", e);
        }
    }
}
