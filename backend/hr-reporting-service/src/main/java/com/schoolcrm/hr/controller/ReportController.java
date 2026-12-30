package com.schoolcrm.hr.controller;

import com.schoolcrm.hr.service.ReportService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@Validated
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/admissions")
    public Map<String, Object> getAdmissionsReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getAdmissionsReport(startDate, endDate);
    }

    @GetMapping("/enquiries/sources")
    public Map<String, Object> getEnquirySourceReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getEnquirySourceReport(startDate, endDate);
    }

    @GetMapping("/enquiries/stages")
    public Map<String, Object> getEnquiryStageReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getEnquiryStageReport(startDate, endDate);
    }

    @GetMapping("/enquiries/follow-ups")
    public Map<String, Object> getFollowUpReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getFollowUpReport(startDate, endDate);
    }


    @GetMapping("/service-payments")
    public Map<String, Object> getServicePaymentReport(
            @RequestParam String serviceType,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getServicePaymentReport(serviceType, startDate, endDate);
    }

    @GetMapping("/attendance")
    public Map<String, Object> getAttendanceReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return reportService.getAttendanceReport(date);
    }

    @GetMapping("/fee-collection")
    public Map<String, Object> getFeeCollectionReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getFeeCollectionReport(startDate, endDate);
    }

    @GetMapping("/expenses")
    public Map<String, Object> getExpenseReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getExpenseReport(startDate, endDate);
    }

    @GetMapping("/salary")
    public Map<String, Object> getSalaryReport(
            @RequestParam @Min(2000) @Max(2200) Integer year,
            @RequestParam @Min(1) @Max(12) Integer month) {
        return reportService.getSalaryReport(year, month);
    }

    @GetMapping("/pending-fees")
    public Map<String, Object> getPendingFeesReport() {
        return reportService.getPendingFeesReport();
    }

    @GetMapping("/summary")
    public Map<String, Object> getSummary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getSummary(startDate, endDate);
    }

    @GetMapping("/expenses/breakdown")
    public Map<String, Object> getExpenseBreakdown(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getExpenseBreakdown(startDate, endDate);
    }

    @GetMapping("/attendance/summary")
    public Map<String, Object> getAttendanceSummary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return reportService.getAttendanceSummary(startDate, endDate);
    }
}
