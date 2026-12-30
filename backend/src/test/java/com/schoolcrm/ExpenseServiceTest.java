
package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import com.schoolcrm.dto.ExpenseRequest;
import com.schoolcrm.entity.Expense;
import com.schoolcrm.repository.ExpenseRepository;
import com.schoolcrm.service.ExpenseService;

import org.junit.jupiter.api.Test;

class ExpenseServiceTest {

    private final ExpenseRepository repository =
        mock(ExpenseRepository.class);

    private final ExpenseService service =
        new ExpenseService(repository);

    @Test
    void clearsBillNameWhenPutRequestSuppliesBlankNameWithoutChangingPath() {

        Expense existing = new Expense();

        existing.setAmount(new BigDecimal("125.00"));
        existing.setCategory("Supplies");
        existing.setExpenseDate(LocalDate.of(2026, 12, 1));
        existing.setBillPath("private/expense/receipt-1.pdf");
        existing.setBillName("old-receipt.pdf");

        ExpenseRequest request = new ExpenseRequest(
            new BigDecimal("125.00"),
            "Supplies",
            LocalDate.of(2026, 12, 1),
            null,
            null,
            "Cash",
            "   ",
            "private/expense/receipt-1.pdf",
            null
        );

        when(repository.findById(7L))
            .thenReturn(Optional.of(existing));

        when(repository.save(existing))
            .thenReturn(existing);

        Expense saved = service.updateExpense(7L, request);

        assertEquals(
            "private/expense/receipt-1.pdf",
            saved.getBillPath()
        );

        assertNull(saved.getBillName());

        verify(repository).save(existing);
    }

    @Test
    void updatesBillNameWhenAttachmentIsReplaced() {

        Expense existing = new Expense();

        existing.setAmount(new BigDecimal("125.00"));
        existing.setCategory("Supplies");
        existing.setExpenseDate(LocalDate.of(2026, 12, 1));
        existing.setBillPath("private/expense/old.pdf");
        existing.setBillName("old.pdf");

        ExpenseRequest request = new ExpenseRequest(
            new BigDecimal("150.00"),
            "Supplies",
            LocalDate.of(2026, 12, 2),
            null,
            null,
            "Cash",
            "new.pdf",
            "private/expense/new.pdf",
            null
        );

        when(repository.findById(8L))
            .thenReturn(Optional.of(existing));

        when(repository.save(existing))
            .thenReturn(existing);

        Expense saved = service.updateExpense(8L, request);

        assertEquals(
            "private/expense/new.pdf",
            saved.getBillPath()
        );

        assertEquals("new.pdf", saved.getBillName());

        verify(repository).save(existing);
    }
}
