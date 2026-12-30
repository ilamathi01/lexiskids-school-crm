
package com.schoolcrm.finance.service;

import com.schoolcrm.finance.entity.Expense;
import com.schoolcrm.finance.dto.ExpenseRequest;
import com.schoolcrm.finance.repository.ExpenseRepository;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;

    public ExpenseService(ExpenseRepository expenseRepository) {
        this.expenseRepository = expenseRepository;
    }

    public List<Expense> getAllExpenses() {
        return expenseRepository.findAll();
    }

    public Expense getExpenseById(Long id) {
        return expenseRepository.findById(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Expense not found."
                    ));
    }

    public List<Expense> getByCategory(String category) {
        return expenseRepository.findByCategoryIgnoreCase(category);
    }

    public List<Expense> getByDateRange(
            LocalDate startDate,
            LocalDate endDate) {

        validateDates(startDate, endDate);

        return expenseRepository.findByExpenseDateBetween(
                startDate,
                endDate
        );
    }

    public BigDecimal getTotalExpense(
            LocalDate startDate,
            LocalDate endDate) {

        validateDates(startDate, endDate);

        return expenseRepository.getTotalExpense(
                startDate,
                endDate
        );
    }

    public Expense createExpense(ExpenseRequest request) {
        Expense expense = fromRequest(request);
        return expenseRepository.save(expense);
    }

    @Transactional
    public Expense updateExpense(
            Long id,
            ExpenseRequest request) {

        Expense existing = expenseRepository.findById(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Expense not found."
                    ));

        Expense updatedExpense = fromRequest(request);

        existing.setAmount(updatedExpense.getAmount());

        // PUT is a full-replacement operation.
        // The request's billName is authoritative even when null.
        existing.setBillName(updatedExpense.getBillName());
        existing.setBillPath(updatedExpense.getBillPath());
        existing.setCategory(updatedExpense.getCategory());
        existing.setDescription(updatedExpense.getDescription());
        existing.setExpenseDate(updatedExpense.getExpenseDate());
        existing.setNotes(updatedExpense.getNotes());
        existing.setPaymentMethod(updatedExpense.getPaymentMethod());
        existing.setVendor(updatedExpense.getVendor());

        return expenseRepository.save(existing);
    }

    public void deleteExpense(Long id) {
        expenseRepository.delete(getExpenseById(id));
    }

    private Expense fromRequest(ExpenseRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                "Expense request is required."
            );
        }

        if (request.amount() == null ||
                request.amount().signum() <= 0) {

            throw new IllegalArgumentException(
                "Expense amount must be greater than zero."
            );
        }

        if (request.category() == null ||
                request.category().isBlank()) {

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

        if (!java.util.Set.of(
                "Cash",
                "UPI",
                "Bank Transfer",
                "Cheque",
                "Card"
        ).contains(value)) {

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

        if (startDate == null ||
                endDate == null ||
                startDate.isAfter(endDate)) {

            throw new IllegalArgumentException(
                "Valid start and end dates are required"
            );
        }
    }
}
