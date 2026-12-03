
package com.schoolcrm.service;

import com.schoolcrm.finance.entity.Expense;
import com.schoolcrm.finance.repository.ExpenseRepository;
import org.springframework.stereotype.Service;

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
                    new RuntimeException("Expense not found: " + id));
    }

    public List<Expense> getByCategory(String category) {
        return expenseRepository.findByCategoryIgnoreCase(category);
    }

    public List<Expense> getByDateRange(
            LocalDate startDate, LocalDate endDate) {

        validateDates(startDate, endDate);

        return expenseRepository.findByExpenseDateBetween(
                startDate, endDate);
    }

    public BigDecimal getTotalExpense(
            LocalDate startDate, LocalDate endDate) {

        validateDates(startDate, endDate);

        return expenseRepository.getTotalExpense(
                startDate, endDate);
    }

    public Expense createExpense(Expense expense) {
        validateExpense(expense);
        expense.setId(null);

        if (expense.getExpenseDate() == null) {
            expense.setExpenseDate(LocalDate.now());
        }

        return expenseRepository.save(expense);
    }

    public Expense updateExpense(Long id, Expense updatedExpense) {
        Expense existing = getExpenseById(id);
        validateExpense(updatedExpense);

        existing.setAmount(updatedExpense.getAmount());
        if (updatedExpense.getBillName() != null
                || !java.util.Objects.equals(existing.getBillPath(), updatedExpense.getBillPath())) {
            existing.setBillName(updatedExpense.getBillName());
        }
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

    private void validateExpense(Expense expense) {
        if (expense.getAmount() == null
                || expense.getCategory() == null
                || expense.getCategory().isBlank()) {
            throw new IllegalArgumentException(
                    "Amount and category are required");
        }

        if (expense.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Expense amount must be greater than zero");
        }

        if (expense.getExpenseDate() == null) {
            expense.setExpenseDate(LocalDate.now());
        }
    }

    private void validateDates(
            LocalDate startDate, LocalDate endDate) {

        if (startDate == null || endDate == null
                || startDate.isAfter(endDate)) {
            throw new IllegalArgumentException(
                    "Valid start and end dates are required");
        }
    }
}
