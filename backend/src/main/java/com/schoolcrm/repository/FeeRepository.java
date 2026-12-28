
package com.schoolcrm.repository;

import com.schoolcrm.entity.Fee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface FeeRepository extends JpaRepository<Fee, Long> {

    // Existing method
    List<Fee> findByStudentId(Long studentId);

    // Dashboard: Total pending fees
    @Query("""
        SELECT COALESCE(
            SUM(
                CASE
                    WHEN (
                        COALESCE(f.totalAmount, 0)
                        - COALESCE(f.discount, 0)
                        - COALESCE(f.paidAmount, 0)
                    ) > 0
                    THEN (
                        COALESCE(f.totalAmount, 0)
                        - COALESCE(f.discount, 0)
                        - COALESCE(f.paidAmount, 0)
                    )
                    ELSE 0
                END
            ), 0
        )
        FROM Fee f
    """)
    BigDecimal getTotalPendingFees();

    // Reports: Fetch only fees with an outstanding balance
    @Query("""
        SELECT f
        FROM Fee f
        WHERE (
            COALESCE(f.totalAmount, 0)
            - COALESCE(f.discount, 0)
            - COALESCE(f.paidAmount, 0)
        ) > 0
    """)
    List<Fee> findPendingFees();
}
