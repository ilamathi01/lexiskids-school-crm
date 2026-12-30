package com.schoolcrm.finance.service;

import com.schoolcrm.finance.dto.FeeReceiptRequest;
import com.schoolcrm.finance.entity.Fee;
import com.schoolcrm.finance.entity.FeePaymentReceipt;
import com.schoolcrm.finance.repository.FeePaymentReceiptRepository;
import com.schoolcrm.finance.repository.FeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class FeeReceiptService {
    private final FeeRepository fees;
    private final FeePaymentReceiptRepository receipts;

    public FeeReceiptService(FeeRepository fees, FeePaymentReceiptRepository receipts) {
        this.fees = fees;
        this.receipts = receipts;
    }

    @Transactional(readOnly = true)
    public List<FeePaymentReceipt> findByFee(Long feeId) {
        if (!fees.existsById(feeId)) throw new IllegalArgumentException("Fee not found: " + feeId);
        return receipts.findByFeeIdOrderByPaymentDateDescIdDesc(feeId);
    }

    @Transactional
    public FeePaymentReceipt create(Long feeId, FeeReceiptRequest request) {
        Fee fee = fees.findByIdForUpdate(feeId)
            .orElseThrow(() -> new IllegalArgumentException("Fee not found: " + feeId));

        if (request.amount() == null || request.amount().signum() <= 0 || request.amount().scale() > 2) {
            throw new IllegalArgumentException("Payment amount must be greater than zero and have at most two decimal places.");
        }
        String method = request.paymentMethod() == null ? "" : request.paymentMethod().trim();
        if (!java.util.Set.of("Cash", "UPI", "Bank Transfer", "Cheque", "Card").contains(method)) {
            throw new IllegalArgumentException("Unsupported payment method.");
        }
        String receiptNumber = request.receiptNumber().trim();
        var duplicate = receipts.findByReceiptNumber(receiptNumber);
        if (duplicate.isPresent()) {
            FeePaymentReceipt existing = duplicate.get();
            if (existing.getFeeId().equals(feeId)
                    && existing.getStudentId().equals(fee.getStudentId())
                    && existing.getAmount().compareTo(request.amount()) == 0
                    && existing.getPaymentMethod().equals(method)
                    && (request.paymentDate() == null || existing.getPaymentDate().equals(request.paymentDate()))
                    && java.util.Objects.equals(existing.getNotes(), trimToNull(request.notes()))) {
                return existing;
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Receipt number is already used for a different payment.");
        }

        if (request.paymentDate() != null && request.paymentDate().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Payment date cannot be in the future.");
        }

        BigDecimal total = zero(fee.getTotalAmount());
        BigDecimal discount = zero(fee.getDiscount());
        BigDecimal paid = zero(fee.getPaidAmount());
        BigDecimal balance = total.subtract(discount).subtract(paid);
        if (total.signum() < 0 || discount.signum() < 0 || discount.compareTo(total) > 0
                || paid.signum() < 0 || balance.signum() < 0) {
            throw new IllegalStateException("Fee record has an invalid balance; correct it before accepting payment.");
        }
        if (request.amount().compareTo(balance) > 0) {
            throw new IllegalArgumentException("Payment exceeds outstanding balance: " + balance);
        }

        FeePaymentReceipt receipt = new FeePaymentReceipt(
            feeId, fee.getStudentId(), request.amount(),
            request.paymentDate() == null ? LocalDateTime.now() : request.paymentDate(),
            method, receiptNumber, trimToNull(request.notes())
        );
        FeePaymentReceipt saved = receipts.save(receipt);

        BigDecimal updatedPaid = paid.add(request.amount());
        fee.setPaidAmount(updatedPaid);
        BigDecimal remaining = total.subtract(discount).subtract(updatedPaid);
        fee.setStatus(remaining.signum() <= 0 ? "PAID" : "PARTIAL");
        fees.save(fee);
        return saved;
    }

    private BigDecimal zero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }
}
