package com.schoolcrm.hr.client;

import java.util.Collections;
import java.util.Map;

import com.schoolcrm.common.config.RestClientAuthSupport;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class DomainAggregationClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
            new ParameterizedTypeReference<>() {};

    private final RestClient restClient;
    private final String academicUrl;
    private final String financeUrl;

    public DomainAggregationClient(
            @Value("${services.academic.url:http://localhost:8082}") String academicUrl,
            @Value("${services.finance.url:http://localhost:8083}") String financeUrl) {
        this.academicUrl = academicUrl;
        this.financeUrl = financeUrl;
        this.restClient = RestClientAuthSupport.createPooledClient();
    }

    public Map<String, Object> getAcademicMetrics() {
        return fetchMap(academicUrl + "/internal/academic/metrics");
    }

    public Map<String, Object> getFinanceMetrics() {
        return fetchMap(financeUrl + "/internal/finance/metrics");
    }

    public Map<String, Object> getAcademicReport(String pathAndQuery) {
        return fetchMap(academicUrl + "/internal/academic/reports/" + pathAndQuery);
    }

    public Map<String, Object> getFinanceReport(String pathAndQuery) {
        return fetchMap(financeUrl + "/internal/finance/reports/" + pathAndQuery);
    }

    private Map<String, Object> fetchMap(String uri) {
        String bearer = RestClientAuthSupport.currentAuthorizationHeader();
        RestClient.RequestHeadersSpec<?> spec = restClient.get().uri(uri);
        if (bearer != null) {
            spec = spec.header(HttpHeaders.AUTHORIZATION, bearer);
        }
        Map<String, Object> body = spec.retrieve().body(MAP_TYPE);
        return body == null ? Collections.emptyMap() : body;
    }
}
