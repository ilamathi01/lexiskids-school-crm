
package com.schoolcrm.controller;

import com.schoolcrm.service.ReportEventPublisher;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/reports")
public class ReportEventsController {

    private final ReportEventPublisher publisher;

    public ReportEventsController(
        ReportEventPublisher publisher
    ) {
        this.publisher = publisher;
    }

    @GetMapping(
        value = "/events",
        produces = MediaType.TEXT_EVENT_STREAM_VALUE
    )
    public SseEmitter events() {
        return publisher.subscribe();
    }
}
