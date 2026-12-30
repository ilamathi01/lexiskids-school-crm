package com.schoolcrm.finance.repository;

import com.schoolcrm.finance.entity.FeePaymentReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface FeePaymentReceiptRepository
        extends JpaRepository<FeePaymentReceipt, Long> {

    List<FeePaymentReceipt> findByFeeIdOrderByPaymentDateDescIdDesc(Long feeId);

    List<FeePaymentReceipt> findByPaymentDateGreaterThanEqualAndPaymentDateLessThanOrderByPaymentDateDesc(
            LocalDateTime startDate,
            LocalDateTime endDate
    );

    Optional<FeePaymentReceipt> findByReceiptNumber(String receiptNumber);

    boolean existsByFeeId(Long feeId);

    @Query("""
        SELECT COALESCE(SUM(r.amount), 0)
        FROM FeePaymentReceipt r
        WHERE r.paymentDate >= :startDate
          AND r.paymentDate < :endDate
    """)
    BigDecimal getTotalCollection(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );
}
