
package com.schoolcrm.finance.controller;

import com.schoolcrm.finance.entity.Expense;
import com.schoolcrm.finance.dto.ExpenseRequest;
import com.schoolcrm.common.storage.PrivateFileService;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import com.schoolcrm.finance.service.ExpenseService;
import com.schoolcrm.finance.service.ReportEventPublisher;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private static final Logger log =
        LoggerFactory.getLogger(ExpenseController.class);

    private final ExpenseService expenseService;
    private final ReportEventPublisher events;
    private final PrivateFileService privateFiles;

    public ExpenseController(
        ExpenseService expenseService,
        ReportEventPublisher events,
        PrivateFileService privateFiles
    ) {
        this.expenseService = expenseService;
        this.events = events;
        this.privateFiles = privateFiles;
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
        @PathVariable String category
    ) {
        return expenseService.getByCategory(category);
    }

    @GetMapping("/date-range")
    public List<Expense> getByDateRange(
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,

        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate
    ) {
        return expenseService.getByDateRange(
            startDate,
            endDate
        );
    }

    @GetMapping("/total")
    public BigDecimal getTotal(
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,

        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate
    ) {
        return expenseService.getTotalExpense(
            startDate,
            endDate
        );
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Expense create(
        @Valid @RequestBody ExpenseRequest expense,
        Authentication authentication
    ) {
        if (
            expense.billPath() != null &&
            !expense.billPath().isBlank()
        ) {
            privateFiles.assertOwned(
                authentication.getName(),
                "expense",
                expense.billPath()
            );
        }

        Expense saved =
            expenseService.createExpense(expense);

        events.publish();

        return saved;
    }

    @PutMapping("/{id}")
    public Expense update(
        @PathVariable Long id,
        @Valid @RequestBody ExpenseRequest expense,
        Authentication authentication
    ) {
        Expense existing =
            expenseService.getExpenseById(id);

        if (
            expense.billPath() != null &&
            !expense.billPath().isBlank()
        ) {
            privateFiles.assertOwned(
                authentication.getName(),
                "expense",
                expense.billPath()
            );
        }

        Expense saved =
            expenseService.updateExpense(id, expense);

        if (
            existing.getBillPath() != null &&
            !existing.getBillPath().isBlank() &&
            !existing.getBillPath().equals(saved.getBillPath())
        ) {
            deleteAttachmentBestEffort(
                authentication.getName(),
                existing.getBillPath()
            );
        }

        events.publish();

        return saved;
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
        @PathVariable Long id,
        Authentication authentication
    ) {
        Expense existing =
            expenseService.getExpenseById(id);

        expenseService.deleteExpense(id);

        if (
            existing.getBillPath() != null &&
            !existing.getBillPath().isBlank()
        ) {
            deleteAttachmentBestEffort(
                authentication.getName(),
                existing.getBillPath()
            );
        }

        events.publish();
    }

    private void deleteAttachmentBestEffort(
        String owner,
        String path
    ) {
        try {
            privateFiles.deleteOwned(
                owner,
                "expense",
                path
            );
        } catch (RuntimeException exception) {
            // Keep private-file metadata so an administrator
            // can retry cleanup without losing its key.
            log.error(
                "Could not delete orphaned expense attachment {}",
                path,
                exception
            );
        }
    }
}
