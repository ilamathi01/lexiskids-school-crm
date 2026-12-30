package com.schoolcrm.auth.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class HealthController {

    private final DataSource dataSource;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> checkHealth() {
        boolean dbHealthy = false;
        String dbMessage = "CONNECTED";

        // Validate that HikariPool can lease and validate a real connection to RDS PostgreSQL
        try (Connection connection = dataSource.getConnection()) {
            if (connection.isValid(2)) { // 2-second timeout
                dbHealthy = true;
            } else {
                dbMessage = "VALIDATION_FAILED";
            }
        } catch (Exception ex) {
            dbMessage = "UNREACHABLE: " + ex.getClass().getSimpleName();
        }

        if (dbHealthy) {
            return ResponseEntity.ok(Map.of(
                "status", "UP",
                "database", dbMessage,
                "timestamp", System.currentTimeMillis()
            ));
        } else {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "status", "DOWN",
                "database", dbMessage,
                "timestamp", System.currentTimeMillis()
            ));
        }
    }
}
