package com.schoolcrm.controller;

import com.schoolcrm.entity.ServicePayment;
import com.schoolcrm.service.ReportEventPublisher;
import com.schoolcrm.service.ServicePaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/service-payments")
public class ServicePaymentController {
    private final ServicePaymentService service;
    private final ReportEventPublisher events;

    public ServicePaymentController(ServicePaymentService service, ReportEventPublisher events) {
        this.service = service;
        this.events = events;
    }

    @PostMapping
    public ResponseEntity<ServicePayment> create(@RequestBody ServicePayment payment) {
        ServicePayment saved = service.create(payment);
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
