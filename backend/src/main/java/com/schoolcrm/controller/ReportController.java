
package com.schoolcrm.controller;

import com.schoolcrm.service.ReportService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@CrossOrigin(origins = "*")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    // Aggregate report endpoint matching frontend ReportPeriod
    @GetMapping("/aggregate")
    public Map<String, Object> getAggregateReport(
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,

        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate,

        @RequestParam(required = false) Integer year,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) String date,
        @RequestParam(required = false) String mode
    ) {
        return reportService.getAggregateReport(startDate, endDate, year, month, date, mode);
    }

    // Attendance report for a specific date
    @GetMapping("/attendance")
    public Map<String, Object> getAttendanceReport(
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate date
    ) {
        return reportService.getAttendanceReport(date);
    }

    // Fee collection report between dates
    @GetMapping("/fee-collection")
    public Map<String, Object> getFeeCollectionReport(
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,

        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate
    ) {
        return reportService.getFeeCollectionReport(
            startDate, endDate
        );
    }

    // Expense report between dates
    @GetMapping("/expenses")
    public Map<String, Object> getExpenseReport(
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,

        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate
    ) {
        return reportService.getExpenseReport(
            startDate, endDate
        );
    }

    // Salary report for a month and year
    @GetMapping("/salary")
    public Map<String, Object> getSalaryReport(
        @RequestParam Integer year,
        @RequestParam Integer month
    ) {
        return reportService.getSalaryReport(year, month);
    }

    // Pending fee report
    @GetMapping("/pending-fees")
    public Map<String, Object> getPendingFeesReport() {
        return reportService.getPendingFeesReport();
    }
}
