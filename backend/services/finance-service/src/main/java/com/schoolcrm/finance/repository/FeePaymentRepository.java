
package com.schoolcrm.finance.repository;

import com.schoolcrm.finance.entity.FeePayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface FeePaymentRepository extends JpaRepository<FeePayment, Long> {

    List<FeePayment> findByStudentId(Long studentId);

    boolean existsByStudentId(Long studentId);

    List<FeePayment> findByFeeStructureId(Long feeStructureId);

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM FeePayment p
        WHERE p.feeStructureId = :feeStructureId
    """)
    BigDecimal getTotalPaidByFeeStructureId(
        @Param("feeStructureId") Long feeStructureId
    );
}
