
package com.schoolcrm.finance.repository;

import com.schoolcrm.finance.entity.Expense;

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

    // Calculate monthly expenses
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
