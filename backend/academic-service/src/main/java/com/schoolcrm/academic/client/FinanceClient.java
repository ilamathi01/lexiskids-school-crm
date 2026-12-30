package com.schoolcrm.academic.client;

import java.util.Map;

import com.schoolcrm.common.config.RestClientAuthSupport;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class FinanceClient {

    private final RestClient restClient;
    private final String financeUrl;

    public FinanceClient(@Value("${services.finance.url:http://localhost:8083}") String financeUrl) {
        this.financeUrl = financeUrl;
        this.restClient = RestClientAuthSupport.createPooledClient();
    }

    public boolean hasLinkedStudentRecords(Long studentId) {
        Map<?, ?> body = RestClientAuthSupport.getWithBearer(
                restClient,
                financeUrl + "/internal/finance/students/" + studentId + "/in-use",
                Map.class);
        return body != null && Boolean.TRUE.equals(body.get("inUse"));
    }
}
