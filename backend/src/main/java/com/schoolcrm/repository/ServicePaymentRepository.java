package com.schoolcrm.repository;

import com.schoolcrm.entity.ServicePayment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface ServicePaymentRepository extends JpaRepository<ServicePayment, Long> {
    List<ServicePayment> findByServiceTypeAndPaymentDateGreaterThanEqualAndPaymentDateLessThanOrderByPaymentDateDesc(
        String serviceType, LocalDateTime start, LocalDateTime end);

    List<ServicePayment> findByPaymentDateGreaterThanEqualAndPaymentDateLessThan(
        LocalDateTime start, LocalDateTime end);

    boolean existsByReceiptNumber(String receiptNumber);
}
