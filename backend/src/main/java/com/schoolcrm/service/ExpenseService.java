
package com.schoolcrm.service;

import com.schoolcrm.entity.Expense;
import com.schoolcrm.dto.ExpenseRequest;
import com.schoolcrm.repository.ExpenseRepository;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Service
public class ExpenseService {

    private static final Set<String> PAYMENT_METHODS = Set.of(
            "Cash",
            "UPI",
            "Bank Transfer",
            "Cheque",
            "Card"
    );

    private final ExpenseRepository expenseRepository;
    private final ReportEventPublisher reportEventPublisher;

    public ExpenseService(
            ExpenseRepository expenseRepository,
            ReportEventPublisher reportEventPublisher) {

        this.expenseRepository = expenseRepository;
        this.reportEventPublisher = reportEventPublisher;
    }

    @Transactional(readOnly = true)
    public List<Expense> getAllExpenses() {
        return expenseRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Expense getExpenseById(Long id) {
        validateId(id);

        return expenseRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Expense not found."
                        ));
    }

    @Transactional(readOnly = true)
    public List<Expense> getByCategory(String category) {

        if (category == null || category.isBlank()) {
            throw new IllegalArgumentException(
                    "Expense category is required."
            );
        }

        return expenseRepository.findByCategoryIgnoreCase(
                category.trim()
        );
    }

    @Transactional(readOnly = true)
    public List<Expense> getByDateRange(
            LocalDate startDate,
            LocalDate endDate) {

        validateDates(startDate, endDate);

        return expenseRepository.findByExpenseDateBetween(
                startDate,
                endDate
        );
    }

    @Transactional(readOnly = true)
    public BigDecimal getTotalExpense(
            LocalDate startDate,
            LocalDate endDate) {

        validateDates(startDate, endDate);

        BigDecimal total = expenseRepository.getTotalExpense(
                startDate,
                endDate
        );

        return total == null ? BigDecimal.ZERO : total;
    }

    @Transactional
    public Expense createExpense(ExpenseRequest request) {

        Expense expense = fromRequest(request);

        Expense saved = expenseRepository.save(expense);

        reportEventPublisher.publish();

        return saved;
    }

    @Transactional
    public Expense updateExpense(
            Long id,
            ExpenseRequest request) {

        validateId(id);

        Expense existing = expenseRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Expense not found."
                        ));

        Expense updatedExpense = fromRequest(request);

        existing.setAmount(updatedExpense.getAmount());
        existing.setBillName(updatedExpense.getBillName());
        existing.setBillPath(updatedExpense.getBillPath());
        existing.setCategory(updatedExpense.getCategory());
        existing.setDescription(updatedExpense.getDescription());
        existing.setExpenseDate(updatedExpense.getExpenseDate());
        existing.setNotes(updatedExpense.getNotes());
        existing.setPaymentMethod(updatedExpense.getPaymentMethod());
        existing.setVendor(updatedExpense.getVendor());

        Expense saved = expenseRepository.save(existing);

        reportEventPublisher.publish();

        return saved;
    }

    @Transactional
    public void deleteExpense(Long id) {

        Expense expense = getExpenseById(id);

        expenseRepository.delete(expense);

        reportEventPublisher.publish();
    }

    private Expense fromRequest(ExpenseRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Expense request is required."
            );
        }

        if (request.amount() == null
                || request.amount().signum() <= 0) {

            throw new IllegalArgumentException(
                    "Expense amount must be greater than zero."
            );
        }

        if (request.category() == null
                || request.category().isBlank()) {

            throw new IllegalArgumentException(
                    "Expense category is required."
            );
        }

        Expense expense = new Expense();

        expense.setAmount(request.amount());
        expense.setCategory(request.category().trim());

        expense.setExpenseDate(
                request.expenseDate() == null
                        ? LocalDate.now()
                        : request.expenseDate()
        );

        expense.setDescription(trim(request.description()));
        expense.setVendor(trim(request.vendor()));

        expense.setPaymentMethod(
                normalizePaymentMethod(request.paymentMethod())
        );

        expense.setBillName(trim(request.billName()));
        expense.setBillPath(trim(request.billPath()));
        expense.setNotes(trim(request.notes()));

        return expense;
    }

    private String normalizePaymentMethod(String method) {

        if (method == null || method.isBlank()) {
            return null;
        }

        String value = method.trim();

        if (!PAYMENT_METHODS.contains(value)) {
            throw new IllegalArgumentException(
                    "Unsupported expense payment method."
            );
        }

        return value;
    }

    private String trim(String value) {
        return value == null || value.isBlank()
                ? null
                : value.trim();
    }

    private void validateDates(
            LocalDate startDate,
            LocalDate endDate) {

        if (startDate == null
                || endDate == null
                || startDate.isAfter(endDate)) {

            throw new IllegalArgumentException(
                    "Valid start and end dates are required."
            );
        }
    }

    private void validateId(Long id) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    "Valid expense ID is required."
            );
        }
    }
}
