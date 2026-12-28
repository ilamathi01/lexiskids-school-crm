
package com.schoolcrm.repository;

import com.schoolcrm.entity.Expense;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface ExpenseRepository
        extends JpaRepository<Expense, Long> {

    List<Expense> findByCategoryIgnoreCase(String category);

    List<Expense> findByExpenseDateBetween(
        LocalDate startDate,
        LocalDate endDate
    );

    @Query("""
        SELECT COALESCE(SUM(e.amount), 0)
        FROM Expense e
        WHERE e.expenseDate >= :startDate
          AND e.expenseDate < :endDate
    """)
    BigDecimal getTotalExpense(
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );
}
