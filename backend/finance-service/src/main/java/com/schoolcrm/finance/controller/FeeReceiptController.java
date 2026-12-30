package com.schoolcrm.finance.controller;

import com.schoolcrm.finance.dto.FeeReceiptRequest;
import com.schoolcrm.finance.entity.FeePaymentReceipt;
import com.schoolcrm.finance.service.FeeReceiptService;
import com.schoolcrm.finance.service.ReportEventPublisher;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/fees/{feeId}/payments")
public class FeeReceiptController {
    private final FeeReceiptService service;
    private final ReportEventPublisher events;

    public FeeReceiptController(FeeReceiptService service, ReportEventPublisher events) {
        this.service = service;
        this.events = events;
    }

    @GetMapping
    public List<FeePaymentReceipt> getByFee(@PathVariable Long feeId) {
        return service.findByFee(feeId);
    }

    @PostMapping
    public ResponseEntity<FeePaymentReceipt> create(
            @PathVariable Long feeId,
            @Valid @RequestBody FeeReceiptRequest request) {
        FeePaymentReceipt saved = service.create(feeId, request);
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
