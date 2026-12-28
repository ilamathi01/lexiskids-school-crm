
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

    // Existing: Find expenses by category

    List<Expense> findByCategoryIgnoreCase(String category);

    // Existing: Find expenses between dates

    List<Expense> findByExpenseDateBetween(
        LocalDate startDate,
        LocalDate endDate
    );

    // Dashboard: Calculate monthly expenses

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
