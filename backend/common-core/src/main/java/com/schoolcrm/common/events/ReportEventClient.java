package com.schoolcrm.common.events;

import com.schoolcrm.common.config.RestClientAuthSupport;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Publishes domain change notifications to hr-reporting-service so SSE report listeners refresh.
 */
@Component
public class ReportEventClient {

    private static final Logger log = LoggerFactory.getLogger(ReportEventClient.class);

    private final RestClient restClient;
    private final String reportingUrl;

    public ReportEventClient(
            @Value("${services.reporting.url:}") String reportingUrl) {
        this.reportingUrl = reportingUrl == null ? "" : reportingUrl.trim();
        this.restClient = RestClientAuthSupport.createPooledClient(2, 3);
    }

    public void publish() {
        publish(RestClientAuthSupport.currentAuthorizationHeader());
    }

    public void publish(String authHeader) {
        if (reportingUrl.isBlank()) {
            return;
        }
        try {
            var spec = restClient.post().uri(reportingUrl + "/internal/reports/events/publish");
            if (authHeader != null && !authHeader.isBlank()) {
                spec = spec.header("Authorization", authHeader);
            }
            spec.retrieve().toBodilessEntity();
        } catch (Exception ex) {
            log.debug("Report SSE notify skipped or unavailable: {}", ex.getMessage());
        }
    }
}
