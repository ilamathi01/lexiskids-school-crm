
package com.schoolcrm.finance.controller;

import com.schoolcrm.finance.entity.Fee;
import com.schoolcrm.finance.service.FeeService;
import com.schoolcrm.finance.service.ReportEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/fees")
public class FeeController {

    private final FeeService service;
    private final ReportEventPublisher events;

    public FeeController(FeeService service, ReportEventPublisher events) {
        this.service = service;
        this.events = events;
    }

    @GetMapping
    public List<Fee> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public Fee getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @GetMapping("/student/{studentId}")
    public List<Fee> getByStudent(@PathVariable Long studentId) {
        return service.getByStudent(studentId);
    }

    @PostMapping
    public ResponseEntity<Fee> create(@RequestBody Fee fee) {
        Fee saved = service.create(fee);
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public Fee update(@PathVariable Long id, @RequestBody Fee fee) {
        Fee saved = service.update(id, fee);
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
