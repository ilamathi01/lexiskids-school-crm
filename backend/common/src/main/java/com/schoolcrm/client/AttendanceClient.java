package com.schoolcrm.client;

import com.schoolcrm.exception.DownstreamUnavailableException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Reads attendance data owned by attendance-service. */
@Component
public class AttendanceClient {

    private final RestClient http;

    public AttendanceClient(@Value("${app.services.attendance-url:http://attendance-service:8080}") String baseUrl) {
        this.http = ServiceHttp.client(baseUrl);
    }

    public List<Map<String, Object>> byDate(LocalDate date) {
        try {
            List<Map<String, Object>> body = http.get().uri("/api/attendance/date/{date}", date)
                    .header(HttpHeaders.AUTHORIZATION, ServiceHttp.callerAuthorization())
                    .retrieve().body(new ParameterizedTypeReference<>() { });
            return body == null ? List.of() : body;
        } catch (RestClientException e) {
            throw new DownstreamUnavailableException("attendance-service", e);
        }
    }
}
