package com.schoolcrm.hr.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import com.schoolcrm.hr.client.DomainAggregationClient;
import com.schoolcrm.hr.entity.Salary;
import com.schoolcrm.hr.repository.SalaryRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class ReportService {

    private final DomainAggregationClient aggregationClient;
    private final SalaryRepository salaryRepository;

    public ReportService(
            DomainAggregationClient aggregationClient,
            SalaryRepository salaryRepository) {
        this.aggregationClient = aggregationClient;
        this.salaryRepository = salaryRepository;
    }

    public Map<String, Object> getAttendanceReport(LocalDate date) {
        if (date == null) {
            throw new IllegalArgumentException("Date is required");
        }
        return aggregationClient.getAcademicReport("attendance?date=" + date);
    }

    public Map<String, Object> getAttendanceSummary(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return aggregationClient.getAcademicReport(
                "attendance/summary?startDate=" + startDate + "&endDate=" + endDate);
    }

    public Map<String, Object> getAdmissionsReport(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return aggregationClient.getAcademicReport(
                "admissions?startDate=" + startDate + "&endDate=" + endDate);
    }

    public Map<String, Object> getEnquirySourceReport(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return aggregationClient.getAcademicReport(
                "enquiries/sources?startDate=" + startDate + "&endDate=" + endDate);
    }

    public Map<String, Object> getEnquiryStageReport(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return aggregationClient.getAcademicReport(
                "enquiries/stages?startDate=" + startDate + "&endDate=" + endDate);
    }

    public Map<String, Object> getFollowUpReport(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return aggregationClient.getAcademicReport(
                "enquiries/follow-ups?startDate=" + startDate + "&endDate=" + endDate);
    }

    public Map<String, Object> getFeeCollectionReport(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return aggregationClient.getFinanceReport(
                "fee-collection?startDate=" + startDate + "&endDate=" + endDate);
    }

    public Map<String, Object> getExpenseReport(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return aggregationClient.getFinanceReport(
                "expenses?startDate=" + startDate + "&endDate=" + endDate);
    }

    public Map<String, Object> getExpenseBreakdown(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return aggregationClient.getFinanceReport(
                "expenses/breakdown?startDate=" + startDate + "&endDate=" + endDate);
    }

    public Map<String, Object> getPendingFeesReport() {
        return aggregationClient.getFinanceReport("pending-fees");
    }

    public Map<String, Object> getSummary(LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        return aggregationClient.getFinanceReport(
                "summary?startDate=" + startDate + "&endDate=" + endDate);
    }

    public Map<String, Object> getServicePaymentReport(String serviceType, LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        if (serviceType == null || serviceType.isBlank()) {
            throw new IllegalArgumentException("serviceType is required");
        }
        String query = UriComponentsBuilder.fromPath("service-payments")
                .queryParam("serviceType", serviceType.trim())
                .queryParam("startDate", startDate)
                .queryParam("endDate", endDate)
                .build()
                .encode()
                .toUriString();
        return aggregationClient.getFinanceReport(query);
    }

    public Map<String, Object> getSalaryReport(Integer year, Integer month) {
        if (year == null || month == null || month < 1 || month > 12) {
            throw new IllegalArgumentException("Valid year and month are required");
        }

        Month m = Month.of(month);
        String fullName = m.getDisplayName(TextStyle.FULL, Locale.ENGLISH);
        String shortName = m.getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
        String padded = String.format("%02d", month);
        String plain = String.valueOf(month);

        List<Salary> matching = salaryRepository.findByYear(year).stream()
                .filter(s -> {
                    String value = s.getMonth() == null ? "" : s.getMonth().trim();
                    return value.equalsIgnoreCase(fullName)
                            || value.equalsIgnoreCase(shortName)
                            || value.equals(padded)
                            || value.equals(plain);
                })
                .toList();

        BigDecimal totalNetSalary = matching.stream()
                .map(Salary::getNetSalary)
                .filter(v -> v != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Map<String, Object>> rows = matching.stream().map(s -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", s.getId());
            row.put("staffId", s.getStaffId());
            row.put("month", s.getMonth());
            row.put("year", s.getYear());
            row.put("netSalary", s.getNetSalary());
            row.put("paymentStatus", s.getPaymentStatus());
            row.put("paymentDate", s.getPaymentDate());
            return row;
        }).toList();

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("year", year);
        report.put("month", month);
        report.put("staffSalaryRecords", rows.size());
        report.put("totalNetSalary", totalNetSalary);
        report.put("salaries", rows);
        return report;
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null || startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("Valid start and end dates are required");
        }
    }
}
