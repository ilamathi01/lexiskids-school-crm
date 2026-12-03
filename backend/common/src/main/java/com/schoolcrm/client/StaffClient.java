package com.schoolcrm.client;

import com.schoolcrm.exception.DownstreamUnavailableException;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Reads staff and payroll data from staff-service, which owns it. */
@Component
public class StaffClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP = new ParameterizedTypeReference<>() { };

    private final RestClient http;

    public StaffClient(@Value("${app.services.staff-url:http://staff-service:8080}") String baseUrl) {
        this.http = ServiceHttp.client(baseUrl);
    }

    public long count() {
        Map<String, Object> body = get("/api/staff/count", Map.of());
        return ((Number) body.getOrDefault("count", 0)).longValue();
    }

    public Map<String, Object> salaryReport(int year, int month) {
        return get("/api/salaries/report?year={y}&month={m}", Map.of("y", year, "m", month));
    }

    private Map<String, Object> get(String uri, Map<String, ?> vars) {
        try {
            Map<String, Object> body = http.get().uri(uri, vars)
                    .header(HttpHeaders.AUTHORIZATION, ServiceHttp.callerAuthorization())
                    .retrieve().body(MAP);
            return body == null ? Map.of() : body;
        } catch (HttpClientErrorException.BadRequest e) {
            throw new IllegalArgumentException("Valid year and month are required");
        } catch (RestClientException e) {
            throw new DownstreamUnavailableException("staff-service", e);
        }
    }
}
