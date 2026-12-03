
package com.schoolcrm.controller;

import com.schoolcrm.engagement.entity.Enquiry;
import com.schoolcrm.service.EnquiryService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/enquiries")
public class EnquiryController {

    private final EnquiryService service;

    public EnquiryController(EnquiryService service) {
        this.service = service;
    }

    @GetMapping
    public List<Enquiry> getAll() {
        return service.getAll();
    }

    @GetMapping("/count")
    public java.util.Map<String, Long> count() {
        return java.util.Map.of("count", service.count());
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
        return service.markFollowUpDone(id, done);
    }

    @PostMapping
    public ResponseEntity<Enquiry> create(@RequestBody Enquiry enquiry) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(enquiry));
    }

    @PutMapping("/{id}")
    public Enquiry update(@PathVariable Long id, @RequestBody Enquiry enquiry) {
        return service.update(id, enquiry);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
