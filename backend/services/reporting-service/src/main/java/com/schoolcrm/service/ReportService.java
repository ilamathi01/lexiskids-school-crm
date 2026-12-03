
package com.schoolcrm.service;

import com.schoolcrm.client.AttendanceClient;
import com.schoolcrm.entity.Salary;

import com.schoolcrm.client.FinanceClient;
import com.schoolcrm.repository.SalaryRepository;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    private final AttendanceClient attendanceClient;
    private final FinanceClient financeClient;
    private final SalaryRepository salaryRepository;

    public ReportService(
            AttendanceClient attendanceClient,
            FinanceClient financeClient,
            SalaryRepository salaryRepository) {

        this.attendanceClient = attendanceClient;
        this.financeClient = financeClient;
        this.salaryRepository = salaryRepository;
    }

    public Map<String, Object> getAttendanceReport(LocalDate date) {
        if (date == null) {
            throw new IllegalArgumentException("Date is required");
        }

        List<Map<String, Object>> records = attendanceClient.byDate(date);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("date", date);
        report.put("totalRecords", records.size());
        report.put("attendance", records);

        return report;
    }

    public Map<String, Object> getFeeCollectionReport(
            LocalDate startDate,
            LocalDate endDate) {
        validateDates(startDate, endDate);
        return financeClient.feeCollection(startDate, endDate);
    }

    public Map<String, Object> getExpenseReport(
            LocalDate startDate,
            LocalDate endDate) {
        validateDates(startDate, endDate);
        return financeClient.expenses(startDate, endDate);
    }

    public Map<String, Object> getSalaryReport(
            Integer year,
            Integer month) {

        if (year == null || year < 2000 || year > 2200
                || month == null || month < 1 || month > 12) {
            throw new IllegalArgumentException(
                    "Valid year and month are required");
        }

        // Salary entity stores month as String.
        List<Salary> salaries =
                salaryRepository.findByYearAndMonth(
                        year, String.valueOf(month));

        BigDecimal totalNetSalary = salaries.stream()
                .map(Salary::getNetSalary)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("year", year);
        report.put("month", month);
        report.put("staffSalaryRecords", salaries.size());
        report.put("totalNetSalary", totalNetSalary);
        report.put("salaries", salaries);

        return report;
    }

    public Map<String, Object> getPendingFeesReport() {
        return financeClient.pendingFees();
    }

    private void validateDates(
            LocalDate startDate,
            LocalDate endDate) {

        if (startDate == null || endDate == null
                || startDate.isAfter(endDate)) {
            throw new IllegalArgumentException(
                    "Valid start and end dates are required");
        }
    }
}
