package com.schoolcrm.client;

import com.schoolcrm.exception.DownstreamUnavailableException;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Reads enquiry data from engagement-service, which owns it. */
@Component
public class EnquiryClient {

    private final RestClient http;

    public EnquiryClient(@Value("${app.services.engagement-url:http://engagement-service:8080}") String baseUrl) {
        this.http = ServiceHttp.client(baseUrl);
    }

    public long count() {
        try {
            Map<?, ?> body = http.get().uri("/api/enquiries/count")
                    .header(HttpHeaders.AUTHORIZATION, ServiceHttp.callerAuthorization())
                    .retrieve().body(Map.class);
            return body == null ? 0 : ((Number) body.get("count")).longValue();
        } catch (RestClientException e) {
            throw new DownstreamUnavailableException("engagement-service", e);
        }
    }
}
