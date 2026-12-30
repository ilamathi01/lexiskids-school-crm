package com.schoolcrm.finance.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.schoolcrm.finance.service.DaycareAttendanceRecordService;
import com.schoolcrm.finance.service.ReportEventPublisher;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/daycare/attendance")
public class DaycareAttendanceRecordController {
    private final DaycareAttendanceRecordService service;
    private final ReportEventPublisher events;

    public DaycareAttendanceRecordController(
            DaycareAttendanceRecordService service,
            ReportEventPublisher events) {
        this.service = service;
        this.events = events;
    }

    @GetMapping
    public List<JsonNode> getAll(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.findAll(date);
    }

    @PostMapping
    public ResponseEntity<JsonNode> save(@RequestBody JsonNode payload) {
        String id = payload == null || payload.get("id") == null ? null : payload.get("id").asText();
        JsonNode saved = service.createOrReplace(id, payload);
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public JsonNode update(@PathVariable String id, @RequestBody JsonNode payload) {
        JsonNode saved = service.createOrReplace(id, payload);
        events.publish();
        return saved;
    }

    @PostMapping("/payments")
    public ResponseEntity<JsonNode> createPayment(@RequestBody JsonNode request) {
        JsonNode saved = service.createPaymentAndBilling(request);
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        service.delete(id);
        events.publish();
        return ResponseEntity.noContent().build();
    }
}
