
package com.schoolcrm.repository;

import com.schoolcrm.entity.FeePayment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface FeePaymentRepository
        extends JpaRepository<FeePayment, Long> {

    // Existing methods

    List<FeePayment> findByStudentId(Long studentId);

    List<FeePayment> findByFeeStructureId(Long feeStructureId);

    List<FeePayment> findByPaymentDateGreaterThanEqualAndPaymentDateLessThan(
        LocalDateTime startDate,
        LocalDateTime endDate
    );

    // Existing: Total collection within date range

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

    // Existing: Total paid by fee structure

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM FeePayment p
        WHERE p.feeStructureId = :feeStructureId
    """)
    BigDecimal getTotalPaidByFeeStructureId(
        @Param("feeStructureId") Long feeStructureId
    );

    // Dashboard: Collection by fee type

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM FeePayment p, Fee f
        WHERE p.feeStructureId = f.id
          AND p.paymentDate >= :startDate
          AND p.paymentDate < :endDate
          AND UPPER(f.feeType) = UPPER(:feeType)
    """)
    BigDecimal getCollectionByFeeType(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate,
        @Param("feeType") String feeType
    );
}
