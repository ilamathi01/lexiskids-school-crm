
package com.schoolcrm.controller;

import com.schoolcrm.entity.Expense;
import com.schoolcrm.service.ExpenseService;
import com.schoolcrm.service.ReportEventPublisher;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;
    private final ReportEventPublisher events;

    public ExpenseController(ExpenseService expenseService, ReportEventPublisher events) {
        this.expenseService = expenseService;
        this.events = events;
    }

    @GetMapping
    public List<Expense> getAll() {
        return expenseService.getAllExpenses();
    }

    @GetMapping("/{id}")
    public Expense getById(@PathVariable Long id) {
        return expenseService.getExpenseById(id);
    }

    @GetMapping("/category/{category}")
    public List<Expense> getByCategory(
            @PathVariable String category) {
        return expenseService.getByCategory(category);
    }

    @GetMapping("/date-range")
    public List<Expense> getByDateRange(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate) {

        return expenseService.getByDateRange(startDate, endDate);
    }

    @GetMapping("/total")
    public BigDecimal getTotal(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate) {

        return expenseService.getTotalExpense(startDate, endDate);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Expense create(@RequestBody Expense expense) {
        Expense saved = expenseService.createExpense(expense);
        events.publish();
        return saved;
    }

    @PutMapping("/{id}")
    public Expense update(
            @PathVariable Long id,
            @RequestBody Expense expense) {
        Expense saved = expenseService.updateExpense(id, expense);
        events.publish();
        return saved;
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        expenseService.deleteExpense(id);
        events.publish();
    }
}
