package com.schoolcrm.repository;

import com.schoolcrm.entity.Fee;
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

    // Get payments by student
    List<FeePayment> findByStudentId(Long studentId);

    // Get payments by fee structure
    List<FeePayment> findByFeeStructureId(Long feeStructureId);

    // Get payments within date range
    List<FeePayment> findByPaymentDateGreaterThanEqualAndPaymentDateLessThan(
            LocalDateTime startDate,
            LocalDateTime endDate
    );

    // Total collection within date range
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

    // Total paid by fee structure
    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM FeePayment p
        WHERE p.feeStructureId = :feeStructureId
    """)
    BigDecimal getTotalPaidByFeeStructureId(
            @Param("feeStructureId") Long feeStructureId
    );

    // Dashboard collection by fee type
    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM FeePayment p, Fee f
        WHERE p.feeStructureId = f.id
          AND p.paymentDate >= :startDate
          AND p.paymentDate < :endDate
          AND UPPER(TRIM(f.feeType)) = UPPER(TRIM(:feeType))
    """)
    BigDecimal getCollectionByFeeType(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            @Param("feeType") String feeType
    );

    // Total collection for a specific student within date range
    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM FeePayment p
        WHERE p.studentId = :studentId
          AND p.paymentDate >= :startDate
          AND p.paymentDate < :endDate
    """)
    BigDecimal getStudentCollection(
            @Param("studentId") Long studentId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    // Latest payments first
    List<FeePayment> findAllByOrderByPaymentDateDesc();

}
