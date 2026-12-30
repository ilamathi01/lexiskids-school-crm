package com.schoolcrm.finance.controller;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import com.schoolcrm.finance.entity.Expense;
import com.schoolcrm.finance.entity.Fee;
import com.schoolcrm.finance.entity.FeePayment;
import com.schoolcrm.finance.entity.FeePaymentReceipt;
import com.schoolcrm.finance.entity.ServicePayment;
import com.schoolcrm.finance.repository.ExpenseRepository;
import com.schoolcrm.finance.repository.FeePaymentReceiptRepository;
import com.schoolcrm.finance.repository.FeePaymentRepository;
import com.schoolcrm.finance.repository.FeeRepository;
import com.schoolcrm.finance.repository.ServicePaymentRepository;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/finance")
public class InternalFinanceController {

    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final FeeRepository feeRepository;
    private final FeePaymentRepository feePaymentRepository;
    private final FeePaymentReceiptRepository receiptRepository;
    private final ExpenseRepository expenseRepository;
    private final ServicePaymentRepository servicePaymentRepository;

    public InternalFinanceController(
            FeeRepository feeRepository,
            FeePaymentRepository feePaymentRepository,
            FeePaymentReceiptRepository receiptRepository,
            ExpenseRepository expenseRepository,
            ServicePaymentRepository servicePaymentRepository) {
        this.feeRepository = feeRepository;
        this.feePaymentRepository = feePaymentRepository;
        this.receiptRepository = receiptRepository;
        this.expenseRepository = expenseRepository;
        this.servicePaymentRepository = servicePaymentRepository;
    }

    @GetMapping("/students/{id}/in-use")
    public Map<String, Boolean> isStudentInUse(@PathVariable Long id) {
        return Map.of("inUse", feeRepository.hasLinkedStudentRecords(id));
    }

    @GetMapping("/metrics")
    public Map<String, Object> metrics() {
        LocalDate today = LocalDate.now(APP_ZONE);
        YearMonth currentMonth = YearMonth.from(today);
        LocalDate monthStart = currentMonth.atDay(1);
        LocalDate nextMonthStart = currentMonth.plusMonths(1).atDay(1);
        LocalDateTime startDt = monthStart.atStartOfDay();
        LocalDateTime endDt = nextMonthStart.atStartOfDay();

        BigDecimal feesCollected = totalFeesCollected(startDt, endDt);
        BigDecimal daycareCollection = zero(servicePaymentRepository.getTotalCollectionByServiceType("DAYCARE", startDt, endDt));
        BigDecimal extraCurricularCollection = zero(servicePaymentRepository.getTotalCollectionByServiceType("EXTRA_CURRICULAR", startDt, endDt));
        BigDecimal extraCurricularSchoolShare = zero(servicePaymentRepository.getSchoolShareCollectionByServiceType("EXTRA_CURRICULAR", startDt, endDt));
        BigDecimal monthlyExpenses = zero(expenseRepository.getTotalExpense(monthStart, nextMonthStart));

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("totalFeeRecords", feeRepository.count());
        data.put("pendingFees", zero(feeRepository.getTotalPendingFees()));
        data.put("feesCollected", feesCollected);
        data.put("daycareCollection", daycareCollection);
        data.put("extraCurricularCollection", extraCurricularCollection);
        data.put("extraCurricularSchoolShare", extraCurricularSchoolShare);
        data.put("monthlyExpenses", monthlyExpenses);
        return data;
    }

    @GetMapping("/reports/fee-collection")
    public Map<String, Object> feeCollectionReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        LocalDateTime startDt = startDate.atStartOfDay();
        LocalDateTime endDt = endDate.plusDays(1).atStartOfDay();

        List<FeePaymentReceipt> receipts = receiptRepository
                .findByPaymentDateGreaterThanEqualAndPaymentDateLessThanOrderByPaymentDateDesc(startDt, endDt);
        List<FeePayment> legacyPayments = feePaymentRepository
                .findByPaymentDateGreaterThanEqualAndPaymentDateLessThan(startDt, endDt);

        List<Map<String, Object>> paymentRows = new ArrayList<>();
        BigDecimal totalCollection = BigDecimal.ZERO;

        for (FeePaymentReceipt receipt : receipts) {
            totalCollection = totalCollection.add(zero(receipt.getAmount()));
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", receipt.getId());
            row.put("amount", receipt.getAmount());
            row.put("paymentDate", receipt.getPaymentDate());
            row.put("paymentMethod", receipt.getPaymentMethod());
            row.put("receiptNumber", receipt.getReceiptNumber());
            row.put("feeStructureId", receipt.getFeeId());
            row.put("feeId", receipt.getFeeId());
            row.put("studentId", receipt.getStudentId());
            row.put("notes", receipt.getNotes());
            paymentRows.add(row);
        }

        for (FeePayment payment : legacyPayments) {
            totalCollection = totalCollection.add(zero(payment.getAmount()));
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", payment.getId());
            row.put("amount", payment.getAmount());
            row.put("paymentDate", payment.getPaymentDate());
            row.put("paymentMethod", payment.getPaymentMethod());
            row.put("receiptNumber", payment.getReceiptNumber());
            row.put("transactionReference", payment.getTransactionReference());
            row.put("notes", payment.getNotes());
            row.put("feeStructureId", payment.getFeeStructureId());
            row.put("studentId", payment.getStudentId());
            paymentRows.add(row);
        }

        paymentRows.sort(Comparator.comparing(
                row -> row.get("paymentDate") == null ? "" : row.get("paymentDate").toString(),
                Comparator.reverseOrder()));

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("paymentCount", paymentRows.size());
        report.put("totalCollection", totalCollection);
        report.put("payments", paymentRows);
        return report;
    }

    @GetMapping("/reports/expenses")
    public Map<String, Object> expenseReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        List<Expense> expenses = expenseRepository.findByExpenseDateBetween(startDate, endDate);
        BigDecimal totalExpenses = expenses.stream()
                .map(Expense::getAmount)
                .map(this::zero)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Map<String, Object>> rows = expenses.stream().map(e -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", e.getId());
            row.put("amount", e.getAmount());
            row.put("category", e.getCategory());
            row.put("description", e.getDescription());
            row.put("expenseDate", e.getExpenseDate());
            row.put("paymentMethod", e.getPaymentMethod());
            row.put("vendor", e.getVendor());
            return row;
        }).toList();

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("expenseCount", rows.size());
        report.put("totalExpenses", totalExpenses);
        report.put("expenses", rows);
        return report;
    }

    @GetMapping("/reports/expenses/breakdown")
    public Map<String, Object> expenseBreakdown(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        List<Expense> expenses = expenseRepository.findByExpenseDateBetween(startDate, endDate);
        BigDecimal totalExpenses = BigDecimal.ZERO;
        Map<String, BigDecimal> breakdown = new LinkedHashMap<>();

        for (Expense expense : expenses) {
            BigDecimal amount = zero(expense.getAmount());
            totalExpenses = totalExpenses.add(amount);
            String category = expense.getCategory() == null || expense.getCategory().isBlank()
                    ? "UNCATEGORIZED"
                    : expense.getCategory().trim();
            breakdown.merge(category, amount, BigDecimal::add);
        }

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("totalExpenses", totalExpenses);
        report.put("categoryBreakdown", breakdown);
        return report;
    }

    @GetMapping("/reports/pending-fees")
    public Map<String, Object> pendingFeesReport() {
        List<Fee> pending = feeRepository.findPendingFees();
        BigDecimal totalPending = BigDecimal.ZERO;
        List<Map<String, Object>> rows = new ArrayList<>(pending.size());

        for (Fee fee : pending) {
            BigDecimal balance = zero(fee.getTotalAmount())
                    .subtract(zero(fee.getDiscount()))
                    .subtract(zero(fee.getPaidAmount()));
            if (balance.signum() > 0) {
                totalPending = totalPending.add(balance);
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", fee.getId());
            row.put("studentId", fee.getStudentId());
            row.put("feeType", fee.getFeeType());
            row.put("termOrMonth", fee.getTermOrMonth());
            row.put("totalAmount", fee.getTotalAmount());
            row.put("discount", fee.getDiscount());
            row.put("paidAmount", fee.getPaidAmount());
            row.put("dueDate", fee.getDueDate());
            row.put("status", fee.getStatus());
            rows.add(row);
        }

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("pendingFeeCount", rows.size());
        report.put("totalPendingAmount", totalPending);
        report.put("fees", rows);
        return report;
    }

    @GetMapping("/reports/summary")
    public Map<String, Object> summaryReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        LocalDateTime startDt = startDate.atStartOfDay();
        LocalDateTime endDt = endDate.plusDays(1).atStartOfDay();

        BigDecimal feesCollected = totalFeesCollected(startDt, endDt);
        BigDecimal daycareCollection = zero(servicePaymentRepository.getTotalCollectionByServiceType("DAYCARE", startDt, endDt));
        BigDecimal extraCurricularCollection = zero(servicePaymentRepository.getTotalCollectionByServiceType("EXTRA_CURRICULAR", startDt, endDt));
        BigDecimal extraCurricularSchoolShare = zero(servicePaymentRepository.getSchoolShareCollectionByServiceType("EXTRA_CURRICULAR", startDt, endDt));
        BigDecimal income = feesCollected.add(daycareCollection).add(extraCurricularSchoolShare);
        BigDecimal expenses = zero(expenseRepository.getTotalExpense(startDate, endDate.plusDays(1)));
        BigDecimal netIncome = income.subtract(expenses);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("income", income);
        report.put("feesCollected", feesCollected);
        report.put("daycareCollection", daycareCollection);
        report.put("extraCurricularCollection", extraCurricularCollection);
        report.put("extraCurricularSchoolShare", extraCurricularSchoolShare);
        report.put("expenses", expenses);
        report.put("netIncome", netIncome);
        return report;
    }

    @GetMapping("/reports/service-payments")
    public Map<String, Object> servicePaymentReport(
            @RequestParam String serviceType,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        if (serviceType == null || serviceType.isBlank()) {
            throw new IllegalArgumentException("serviceType is required");
        }
        String normalizedType = serviceType.trim().toUpperCase(Locale.ROOT);
        LocalDateTime startDt = startDate.atStartOfDay();
        LocalDateTime endDt = endDate.plusDays(1).atStartOfDay();

        List<ServicePayment> list = servicePaymentRepository
                .findByServiceTypeAndPaymentDateGreaterThanEqualAndPaymentDateLessThanOrderByPaymentDateDesc(
                        normalizedType, startDt, endDt);

        BigDecimal totalCollection = BigDecimal.ZERO;
        BigDecimal schoolShareTotal = BigDecimal.ZERO;
        BigDecimal providerShareTotal = BigDecimal.ZERO;
        List<Map<String, Object>> rows = new ArrayList<>(list.size());

        for (ServicePayment p : list) {
            BigDecimal amount = zero(p.getAmount());
            totalCollection = totalCollection.add(amount);

            BigDecimal schoolShare = p.getSchoolSharePercent() != null
                    ? amount.multiply(p.getSchoolSharePercent()).divide(HUNDRED, 2, RoundingMode.HALF_UP)
                    : ("EXTRA_CURRICULAR".equals(normalizedType) ? BigDecimal.ZERO : amount);
            BigDecimal providerShare = p.getProviderSharePercent() != null
                    ? amount.multiply(p.getProviderSharePercent()).divide(HUNDRED, 2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            schoolShareTotal = schoolShareTotal.add(schoolShare);
            providerShareTotal = providerShareTotal.add(providerShare);

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", p.getId());
            row.put("studentId", p.getStudentId());
            row.put("amount", amount);
            row.put("paymentDate", p.getPaymentDate());
            row.put("paymentMethod", p.getPaymentMethod());
            row.put("receiptNumber", p.getReceiptNumber());
            row.put("description", p.getDescription());
            row.put("schoolShareAmount", schoolShare);
            row.put("providerShareAmount", providerShare);
            rows.add(row);
        }

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("serviceType", normalizedType);
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("paymentCount", rows.size());
        report.put("totalCollection", totalCollection);
        report.put("schoolShareTotal", schoolShareTotal);
        report.put("providerShareTotal", providerShareTotal);
        report.put("payments", rows);
        return report;
    }

    private BigDecimal totalFeesCollected(LocalDateTime startDt, LocalDateTime endDt) {
        return zero(receiptRepository.getTotalCollection(startDt, endDt))
                .add(zero(feePaymentRepository.getTotalCollection(startDt, endDt)));
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null || startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("Valid start and end dates are required");
        }
    }

    private BigDecimal zero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
