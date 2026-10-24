
package com.schoolcrm.controller;

import com.schoolcrm.entity.Fee;
import com.schoolcrm.service.FeeService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/fees")
@CrossOrigin(origins = "*")
public class FeeController {

    private final FeeService service;

    public FeeController(FeeService service) {
        this.service = service;
    }

    @GetMapping
    public List<Fee> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public Fee getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @GetMapping("/summary")
    public java.util.Map<String, Object> getSummary() {
        return service.getFeeSummary();
    }

    @GetMapping("/type/{feeType}")
    public List<Fee> getByType(@PathVariable String feeType) {
        return service.getByFeeType(feeType);
    }

    @GetMapping("/student/{studentId}")
    public List<Fee> getByStudent(@PathVariable Long studentId) {
        return service.getByStudent(studentId);
    }

    @PostMapping
    public ResponseEntity<Fee> create(@RequestBody Fee fee) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(fee));
    }

    @PutMapping("/{id}")
    public Fee update(@PathVariable Long id, @RequestBody Fee fee) {
        return service.update(id, fee);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
