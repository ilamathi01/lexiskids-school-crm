
package com.schoolcrm.academic.controller;

import com.schoolcrm.academic.entity.Enquiry;
import com.schoolcrm.academic.service.EnquiryService;
import com.schoolcrm.academic.service.ReportEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/enquiries")
public class EnquiryController {

    private final EnquiryService service;
    private final ReportEventPublisher events;

    public EnquiryController(EnquiryService service, ReportEventPublisher events) {
        this.service = service;
        this.events = events;
    }

    @GetMapping
    public List<Enquiry> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public Enquiry getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @GetMapping("/stage/{stage}")
    public List<Enquiry> getByStage(@PathVariable String stage) {
        return service.getByStage(stage);
    }

    @GetMapping("/follow-ups/due")
    public List<Enquiry> getFollowUpsDue() {
        return service.getFollowUpsDue();
    }

    @PutMapping("/{id}/follow-up-done")
    public Enquiry markFollowUpDone(
            @PathVariable Long id,
            @RequestParam(defaultValue = "true") boolean done) {
        Enquiry saved = service.markFollowUpDone(id, done);
        events.publish();
        return saved;
    }

    @PostMapping
    public ResponseEntity<Enquiry> create(@RequestBody Enquiry enquiry) {
        Enquiry saved = service.create(enquiry);
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public Enquiry update(@PathVariable Long id, @RequestBody Enquiry enquiry) {
        Enquiry saved = service.update(id, enquiry);
        events.publish();
        return saved;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        events.publish();
        return ResponseEntity.noContent().build();
    }
}
