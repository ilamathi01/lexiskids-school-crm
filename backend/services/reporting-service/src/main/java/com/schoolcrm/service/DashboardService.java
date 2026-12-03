package com.schoolcrm.service;

import com.schoolcrm.client.FinanceClient;
import com.schoolcrm.client.StudentClient;
import com.schoolcrm.repository.EnquiryRepository;
import com.schoolcrm.repository.StaffRepository;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class DashboardService {

    private final StudentClient studentClient;
    private final StaffRepository staffRepository;
    private final EnquiryRepository enquiryRepository;
    private final FinanceClient financeClient;

    public DashboardService(
        StudentClient studentClient,
        StaffRepository staffRepository,
        EnquiryRepository enquiryRepository,
        FinanceClient financeClient
    ) {
        this.studentClient = studentClient;
        this.staffRepository = staffRepository;
        this.enquiryRepository = enquiryRepository;
        this.financeClient = financeClient;
    }

    public Map<String, Object> getDashboardSummary() {
        YearMonth currentMonth = YearMonth.now();
        Map<String, Object> finance = financeClient.dashboard(
            currentMonth.atDay(1), currentMonth.atEndOfMonth());

        BigDecimal monthlyCollections = amount(finance.get("monthlyFeeCollections"));
        BigDecimal totalExpenses = amount(finance.get("monthlyExpenses"));

        Map<String, Object> dashboard = new LinkedHashMap<>();

        dashboard.put("date", LocalDate.now());
        dashboard.put("totalStudents", studentClient.count());
        dashboard.put("totalStaff", staffRepository.count());
        dashboard.put("totalEnquiries", enquiryRepository.count());
        dashboard.put("totalFeeRecords", finance.getOrDefault("totalFeeRecords", 0));
        dashboard.put("totalPendingFees", amount(finance.get("totalPendingFees")));
        dashboard.put("monthlyFeeCollections", monthlyCollections);
        dashboard.put("monthlyExpenses", totalExpenses);
        dashboard.put("monthlyBalance", monthlyCollections.subtract(totalExpenses));

        return dashboard;
    }

    private BigDecimal amount(Object value) {
        return value == null ? BigDecimal.ZERO : new BigDecimal(value.toString());
    }
}