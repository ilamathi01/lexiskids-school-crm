package com.schoolcrm.client;

import com.schoolcrm.exception.DownstreamUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Asks attendance and finance whether they hold records for a student (they own that data). */
@Component
public class LinkedRecordsClient {

    private final RestClient attendance;
    private final RestClient finance;

    public LinkedRecordsClient(
            @Value("${app.services.attendance-url:http://attendance-service:8080}") String attendanceUrl,
            @Value("${app.services.finance-url:http://finance-service:8080}") String financeUrl) {
        this.attendance = ServiceHttp.client(attendanceUrl);
        this.finance = ServiceHttp.client(financeUrl);
    }

    public boolean hasLinkedRecords(Long studentId) {
        return check(attendance, "attendance-service", "/api/attendance/student/{id}/exists", studentId)
                || check(finance, "finance-service", "/api/fees/student/{id}/linked", studentId);
    }

    private boolean check(RestClient client, String name, String path, Long id) {
        try {
            Boolean result = client.get().uri(path, id)
                    .header(HttpHeaders.AUTHORIZATION, ServiceHttp.callerAuthorization())
                    .retrieve().body(Boolean.class);
            return Boolean.TRUE.equals(result);
        } catch (RestClientException e) {
            throw new DownstreamUnavailableException(name, e);
        }
    }
}
