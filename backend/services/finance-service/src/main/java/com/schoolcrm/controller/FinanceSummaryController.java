package com.schoolcrm.controller;

import com.schoolcrm.service.FinanceSummaryService;
import java.time.LocalDate;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Internal aggregates consumed by reporting-service; not routed through the public gateway. */
@RestController
@RequestMapping("/api/finance/summary")
public class FinanceSummaryController {

    private final FinanceSummaryService service;

    public FinanceSummaryController(FinanceSummaryService service) {
        this.service = service;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return service.dashboard(start, end);
    }

    @GetMapping("/fee-collection")
    public Map<String, Object> feeCollection(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return service.feeCollectionReport(start, end);
    }

    @GetMapping("/expenses")
    public Map<String, Object> expenses(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return service.expenseReport(start, end);
    }

    @GetMapping("/pending-fees")
    public Map<String, Object> pendingFees() {
        return service.pendingFeesReport();
    }
}
