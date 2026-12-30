
package com.schoolcrm.hr.controller;

import com.schoolcrm.hr.service.ReportEventPublisher;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
public class ReportEventsController {

    private final ReportEventPublisher publisher;

    public ReportEventsController(
        ReportEventPublisher publisher
    ) {
        this.publisher = publisher;
    }

    @GetMapping(
        value = "/api/reports/events",
        produces = MediaType.TEXT_EVENT_STREAM_VALUE
    )
    public SseEmitter events() {
        return publisher.subscribe();
    }

    @PostMapping("/internal/reports/events/publish")
    public ResponseEntity<Void> publish() {
        publisher.publish();
        return ResponseEntity.accepted().build();
    }
}
