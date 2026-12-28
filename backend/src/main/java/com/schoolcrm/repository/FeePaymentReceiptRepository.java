package com.schoolcrm.repository;

import com.schoolcrm.entity.FeePaymentReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface FeePaymentReceiptRepository extends JpaRepository<FeePaymentReceipt, Long> {
    List<FeePaymentReceipt> findByFeeIdOrderByPaymentDateDescIdDesc(Long feeId);
    Optional<FeePaymentReceipt> findByReceiptNumber(String receiptNumber);
    boolean existsByFeeId(Long feeId);
}
