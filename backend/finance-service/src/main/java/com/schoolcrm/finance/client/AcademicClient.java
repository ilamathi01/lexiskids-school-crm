package com.schoolcrm.finance.client;

import java.util.Map;

import com.schoolcrm.common.config.RestClientAuthSupport;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class AcademicClient {

    private final RestClient restClient;
    private final String academicUrl;

    public AcademicClient(@Value("${services.academic.url:http://localhost:8082}") String academicUrl) {
        this.academicUrl = academicUrl;
        this.restClient = RestClientAuthSupport.createPooledClient();
    }

    public boolean existsStudent(Long studentId) {
        if (studentId == null || studentId <= 0) {
            return false;
        }
        Map<?, ?> body = RestClientAuthSupport.getWithBearer(
                restClient,
                academicUrl + "/internal/academic/students/" + studentId + "/exists",
                Map.class);
        return body != null && Boolean.TRUE.equals(body.get("exists"));
    }
}
