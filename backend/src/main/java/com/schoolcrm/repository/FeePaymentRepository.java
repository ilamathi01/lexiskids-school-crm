
package com.schoolcrm.repository;

import com.schoolcrm.entity.FeePayment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public interface FeePaymentRepository
        extends JpaRepository<FeePayment, Long> {

    List<FeePayment> findByStudentId(Long studentId);

    List<FeePayment> findByFeeStructureId(Long feeStructureId);

    List<FeePayment> findByPaymentDateGreaterThanEqualAndPaymentDateLessThan(
        LocalDateTime startDate,
        LocalDateTime endDate
    );

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM FeePayment p
        WHERE p.paymentDate >= :startDate
          AND p.paymentDate < :endDate
    """)
    BigDecimal getTotalCollection(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM FeePayment p
        WHERE p.feeStructureId = :feeStructureId
    """)
    BigDecimal getTotalPaidByFeeStructureId(
        @Param("feeStructureId") Long feeStructureId
    );
}
