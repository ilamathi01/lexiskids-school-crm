package com.schoolcrm.finance.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.schoolcrm.finance.service.DaycareAttendanceRecordService;
import com.schoolcrm.finance.service.ReportEventPublisher;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

/**
 * Daycare records are free-form JSON. The service works with Jackson 2 JsonNode, but
 * Spring Boot 4 binds HTTP bodies with Jackson 3, which cannot create a Jackson 2
 * JsonNode (every POST failed with 500). So the body is read/written as raw JSON text
 * and converted with the same Jackson 2 ObjectMapper the service uses.
 */
@RestController
@RequestMapping(value = "/api/daycare/attendance", produces = MediaType.APPLICATION_JSON_VALUE)
public class DaycareAttendanceRecordController {
    private final DaycareAttendanceRecordService service;
    private final ReportEventPublisher events;
    private final ObjectMapper mapper;

    public DaycareAttendanceRecordController(
            DaycareAttendanceRecordService service,
            ReportEventPublisher events,
            ObjectMapper mapper) {
        this.service = service;
        this.events = events;
        this.mapper = mapper;
    }

    @GetMapping
    public String getAll(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return write(service.findAll(date));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> save(@RequestBody String body) {
        JsonNode payload = read(body);
        String id = payload.get("id") == null ? null : payload.get("id").asText();
        JsonNode saved = service.createOrReplace(id, payload);
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(write(saved));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public String update(@PathVariable String id, @RequestBody String body) {
        JsonNode saved = service.createOrReplace(id, read(body));
        events.publish();
        return write(saved);
    }

    @PostMapping(value = "/payments", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> createPayment(@RequestBody String body) {
        JsonNode saved = service.createPaymentAndBilling(read(body));
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(write(saved));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        service.delete(id);
        events.publish();
        return ResponseEntity.noContent().build();
    }

    private JsonNode read(String body) {
        try {
            JsonNode node = body == null || body.isBlank() ? null : mapper.readTree(body);
            if (node == null || !node.isObject()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request body must be a JSON object");
            }
            return node;
        } catch (JsonProcessingException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request body is not valid JSON");
        }
    }

    private String write(Object value) {
        try {
            return mapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialise daycare record", e);
        }
    }
}
