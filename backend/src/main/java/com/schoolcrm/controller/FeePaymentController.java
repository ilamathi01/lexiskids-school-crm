
package com.schoolcrm.controller;

import com.schoolcrm.entity.FeePayment;
import com.schoolcrm.service.FeePaymentService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/fee-payments")
@CrossOrigin(origins = "*")
public class FeePaymentController {

    private final FeePaymentService service;

    public FeePaymentController(FeePaymentService service) {
        this.service = service;
    }

    @GetMapping
    public List<FeePayment> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public FeePayment getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @GetMapping("/fee/{feeId}")
    public List<FeePayment> getByFeeId(@PathVariable Long feeId) {
        return service.getByFeeId(feeId);
    }

    @GetMapping("/student/{studentId}")
    public List<FeePayment> getByStudent(@PathVariable Long studentId) {
        return service.getByStudent(studentId);
    }

    @GetMapping("/fee-structure/{feeStructureId}")
    public List<FeePayment> getByFeeStructure(
            @PathVariable Long feeStructureId) {
        return service.getByFeeStructure(feeStructureId);
    }

    @GetMapping("/fee-structure/{feeStructureId}/paid")
    public BigDecimal getPaidAmount(@PathVariable Long feeStructureId) {
        return service.getPaidAmount(feeStructureId);
    }

    @GetMapping("/fee-structure/{feeStructureId}/balance")
    public BigDecimal getBalance(@PathVariable Long feeStructureId) {
        return service.getBalance(feeStructureId);
    }

    @PostMapping
    public ResponseEntity<FeePayment> create(@RequestBody FeePayment payment) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.create(payment));
    }

    @PutMapping("/{id}")
    public FeePayment update(
            @PathVariable Long id,
            @RequestBody FeePayment payment) {
        return service.update(id, payment);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
