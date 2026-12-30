
package com.schoolcrm.repository;

import com.schoolcrm.entity.Expense;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface ExpenseRepository
        extends JpaRepository<Expense, Long> {

    // Find expenses by category
    List<Expense> findByCategoryIgnoreCase(String category);

    // Find expenses between dates
    List<Expense> findByExpenseDateBetween(
            LocalDate startDate,
            LocalDate endDate
    );

    // Monthly expense total.
    // Start date inclusive, end date exclusive.
    @Query("""
        SELECT COALESCE(SUM(e.amount), 0)
        FROM Expense e
        WHERE e.expenseDate >= :startDate
          AND e.expenseDate < :endDate
          AND e.amount > 0
    """)
    BigDecimal getTotalExpense(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    // Total expenses for a category within a date range
    @Query("""
        SELECT COALESCE(SUM(e.amount), 0)
        FROM Expense e
        WHERE e.expenseDate >= :startDate
          AND e.expenseDate < :endDate
          AND LOWER(TRIM(e.category)) = LOWER(TRIM(:category))
          AND e.amount > 0
    """)
    BigDecimal getTotalExpenseByCategory(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("category") String category
    );
}
