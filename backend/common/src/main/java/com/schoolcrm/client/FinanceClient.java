package com.schoolcrm.client;

import com.schoolcrm.exception.DownstreamUnavailableException;
import java.time.LocalDate;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Reads aggregates computed by finance-service, which owns fees, payments and expenses. */
@Component
public class FinanceClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP = new ParameterizedTypeReference<>() { };

    private final RestClient http;

    public FinanceClient(@Value("${app.services.finance-url:http://finance-service:8080}") String baseUrl) {
        this.http = ServiceHttp.client(baseUrl);
    }

    public Map<String, Object> dashboard(LocalDate start, LocalDate end) {
        return get("/api/finance/summary/dashboard?start={s}&end={e}", start, end);
    }

    public Map<String, Object> feeCollection(LocalDate start, LocalDate end) {
        return get("/api/finance/summary/fee-collection?start={s}&end={e}", start, end);
    }

    public Map<String, Object> expenses(LocalDate start, LocalDate end) {
        return get("/api/finance/summary/expenses?start={s}&end={e}", start, end);
    }

    public Map<String, Object> pendingFees() {
        return get("/api/finance/summary/pending-fees", null, null);
    }

    private Map<String, Object> get(String uri, LocalDate start, LocalDate end) {
        try {
            Map<String, Object> body = (start == null
                    ? http.get().uri(uri)
                    : http.get().uri(uri, Map.of("s", start, "e", end)))
                    .header(HttpHeaders.AUTHORIZATION, ServiceHttp.callerAuthorization())
                    .retrieve().body(MAP);
            return body == null ? Map.of() : body;
        } catch (HttpClientErrorException.BadRequest e) {
            throw new IllegalArgumentException("Valid start and end dates are required");
        } catch (RestClientException e) {
            throw new DownstreamUnavailableException("finance-service", e);
        }
    }
}
