
package com.schoolcrm.finance.repository;

import com.schoolcrm.finance.entity.Fee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface FeeRepository extends JpaRepository<Fee, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM Fee f WHERE f.id = :id")
    Optional<Fee> findByIdForUpdate(@Param("id") Long id);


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

    @Query(value = """
        SELECT EXISTS (
            SELECT 1 FROM crm_fee WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_fee_payments WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_fee_structures WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_service_payments WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_daycare_attendance WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_fee_payment_receipts WHERE student_id = :id
        )
        """, nativeQuery = true)
    boolean hasLinkedStudentRecords(@Param("id") Long id);
}
