package com.schoolcrm.finance.repository;

import com.schoolcrm.finance.entity.ServicePayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ServicePaymentRepository
        extends JpaRepository<ServicePayment, Long> {

    List<ServicePayment>
    findByServiceTypeAndPaymentDateGreaterThanEqualAndPaymentDateLessThanOrderByPaymentDateDesc(
            String serviceType,
            LocalDateTime start,
            LocalDateTime end
    );

    List<ServicePayment> findByPaymentDateGreaterThanEqualAndPaymentDateLessThan(
            LocalDateTime start,
            LocalDateTime end
    );

    boolean existsByReceiptNumber(String receiptNumber);

    Optional<ServicePayment> findByReceiptNumber(String receiptNumber);

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM ServicePayment p
        WHERE UPPER(p.serviceType) = UPPER(:serviceType)
          AND p.paymentDate >= :startDate
          AND p.paymentDate < :endDate
    """)
    BigDecimal getTotalCollectionByServiceType(
            @Param("serviceType") String serviceType,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    @Query("""
        SELECT COALESCE(
            SUM(p.amount * p.schoolSharePercent / 100.0),
            0
        )
        FROM ServicePayment p
        WHERE UPPER(p.serviceType) = UPPER(:serviceType)
          AND p.paymentDate >= :startDate
          AND p.paymentDate < :endDate
          AND p.schoolSharePercent IS NOT NULL
    """)
    BigDecimal getSchoolShareCollectionByServiceType(
            @Param("serviceType") String serviceType,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );
}
