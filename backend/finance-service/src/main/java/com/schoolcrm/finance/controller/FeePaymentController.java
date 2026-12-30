
package com.schoolcrm.finance.controller;

import com.schoolcrm.finance.dto.FeePaymentRequest;
import com.schoolcrm.finance.entity.FeePayment;
import com.schoolcrm.finance.service.FeePaymentService;
import com.schoolcrm.finance.service.ReportEventPublisher;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/fee-payments")
public class FeePaymentController {

    private final FeePaymentService service;
    private final ReportEventPublisher events;

    public FeePaymentController(
        FeePaymentService service,
        ReportEventPublisher events
    ) {
        this.service = service;
        this.events = events;
    }

    @GetMapping
    public List<FeePayment> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public FeePayment getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @GetMapping("/student/{studentId}")
    public List<FeePayment> getByStudent(
        @PathVariable Long studentId
    ) {
        return service.getByStudent(studentId);
    }

    @GetMapping("/fee-structure/{feeStructureId}")
    public List<FeePayment> getByFeeStructure(
        @PathVariable Long feeStructureId
    ) {
        return service.getByFeeStructure(feeStructureId);
    }

    @GetMapping("/fee-structure/{feeStructureId}/paid")
    public BigDecimal getPaidAmount(
        @PathVariable Long feeStructureId
    ) {
        return service.getPaidAmount(feeStructureId);
    }

    @GetMapping("/fee-structure/{feeStructureId}/balance")
    public BigDecimal getBalance(
        @PathVariable Long feeStructureId
    ) {
        return service.getBalance(feeStructureId);
    }

    @PostMapping
    public ResponseEntity<FeePayment> create(
        @Valid @RequestBody FeePaymentRequest request
    ) {
        FeePayment saved = service.create(toEntity(request));
        events.publish();

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(saved);
    }

    @PutMapping("/{id}")
    public FeePayment update(
        @PathVariable Long id,
        @Valid @RequestBody FeePaymentRequest request
    ) {
        FeePayment saved =
            service.update(id, toEntity(request));

        events.publish();

        return saved;
    }

    private FeePayment toEntity(FeePaymentRequest request) {
        FeePayment payment = new FeePayment();

        payment.setAmount(request.amount());
        payment.setNotes(request.notes());
        payment.setPaymentDate(request.paymentDate());
        payment.setPaymentMethod(request.paymentMethod());
        payment.setReceiptNumber(request.receiptNumber());
        payment.setTransactionReference(
            request.transactionReference()
        );
        payment.setFeeStructureId(request.feeStructureId());
        payment.setStudentId(request.studentId());

        return payment;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
        @PathVariable Long id
    ) {
        service.delete(id);
        events.publish();

        return ResponseEntity.noContent().build();
    }
}
