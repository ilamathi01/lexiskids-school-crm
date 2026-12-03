
package com.schoolcrm.service;

import com.schoolcrm.client.AttendanceClient;
import com.schoolcrm.client.FinanceClient;
import com.schoolcrm.client.StaffClient;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    private final AttendanceClient attendanceClient;
    private final FinanceClient financeClient;
    private final StaffClient staffClient;

    public ReportService(
            AttendanceClient attendanceClient,
            FinanceClient financeClient,
            StaffClient staffClient) {

        this.attendanceClient = attendanceClient;
        this.financeClient = financeClient;
        this.staffClient = staffClient;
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

        return staffClient.salaryReport(year, month);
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
