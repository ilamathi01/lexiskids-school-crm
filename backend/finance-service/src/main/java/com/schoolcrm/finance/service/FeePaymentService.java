
package com.schoolcrm.finance.service;

import com.schoolcrm.finance.entity.FeePayment;
import com.schoolcrm.finance.entity.FeeStructure;
import com.schoolcrm.finance.repository.FeePaymentRepository;
import com.schoolcrm.finance.repository.FeeStructureRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class FeePaymentService {

    private static final BigDecimal ZERO = BigDecimal.ZERO;

    private final FeePaymentRepository paymentRepository;
    private final FeeStructureRepository structureRepository;

    public FeePaymentService(
            FeePaymentRepository paymentRepository,
            FeeStructureRepository structureRepository) {
        this.paymentRepository = paymentRepository;
        this.structureRepository = structureRepository;
    }

    public List<FeePayment> getAll() {
        return paymentRepository.findAll();
    }

    public FeePayment getById(Long id) {
        return paymentRepository.findById(id)
            .orElseThrow(() ->
                new IllegalArgumentException("Payment not found: " + id));
    }

    public List<FeePayment> getByStudent(Long studentId) {
        return paymentRepository.findByStudentId(studentId);
    }

    public List<FeePayment> getByFeeStructure(Long feeStructureId) {
        return paymentRepository.findByFeeStructureId(feeStructureId);
    }

    @Transactional
    public FeePayment create(FeePayment payment) {

        payment.setId(null);
        validate(payment);

        FeeStructure structure =
            getStructure(payment.getFeeStructureId());

        validateStudentOwnership(structure, payment.getStudentId());

        BigDecimal alreadyPaid = getTotalPaid(
            payment.getFeeStructureId());

        BigDecimal balance =
            calculateRemainingBalance(structure, alreadyPaid);

        if (payment.getAmount().compareTo(balance) > 0) {
            throw new IllegalArgumentException(
                "Payment exceeds remaining balance: " + balance);
        }

        if (payment.getPaymentDate() == null) {
            payment.setPaymentDate(LocalDateTime.now());
        }

        return paymentRepository.save(payment);
    }

    @Transactional
    public FeePayment update(Long id, FeePayment input) {

        FeePayment current = getById(id);

        validate(input);

        FeeStructure structure =
            getStructure(input.getFeeStructureId());

        validateStudentOwnership(structure, input.getStudentId());

        BigDecimal alreadyPaid;

        if (current.getFeeStructureId()
                .equals(input.getFeeStructureId())) {

            BigDecimal totalPaid =
                getTotalPaid(current.getFeeStructureId());

            alreadyPaid = totalPaid.subtract(current.getAmount());

        } else {

            alreadyPaid = getTotalPaid(input.getFeeStructureId());
        }

        BigDecimal balance =
            calculateRemainingBalance(structure, alreadyPaid);

        if (input.getAmount().compareTo(balance) > 0) {
            throw new IllegalArgumentException(
                "Payment exceeds remaining balance: " + balance);
        }

        current.setAmount(input.getAmount());
        current.setNotes(input.getNotes());

        current.setPaymentDate(
            input.getPaymentDate() == null
                ? LocalDateTime.now()
                : input.getPaymentDate());

        current.setPaymentMethod(input.getPaymentMethod());
        current.setReceiptNumber(input.getReceiptNumber());
        current.setTransactionReference(
            input.getTransactionReference());

        current.setFeeStructureId(input.getFeeStructureId());
        current.setStudentId(input.getStudentId());

        return paymentRepository.save(current);
    }

    @Transactional
    public void delete(Long id) {
        paymentRepository.delete(getById(id));
    }

    public BigDecimal getPaidAmount(Long feeStructureId) {
        getStructure(feeStructureId);
        return getTotalPaid(feeStructureId);
    }

    public BigDecimal getBalance(Long feeStructureId) {

        FeeStructure structure = getStructure(feeStructureId);

        BigDecimal paid = getTotalPaid(feeStructureId);

        return calculateRemainingBalance(structure, paid);
    }

    private BigDecimal calculateRemainingBalance(
            FeeStructure structure,
            BigDecimal alreadyPaid) {

        BigDecimal totalFee = structure.getAmount();
        BigDecimal discount = zeroIfNull(structure.getDiscount());
        BigDecimal paid = zeroIfNull(alreadyPaid);

        if (totalFee == null || totalFee.compareTo(ZERO) < 0) {
            throw new IllegalStateException(
                "Invalid fee structure amount");
        }

        if (discount.compareTo(ZERO) < 0
                || discount.compareTo(totalFee) > 0) {
            throw new IllegalStateException(
                "Invalid fee structure discount");
        }

        if (paid.compareTo(ZERO) < 0) {
            throw new IllegalStateException(
                "Invalid total paid amount");
        }

        BigDecimal payableAmount = totalFee.subtract(discount);

        BigDecimal balance = payableAmount.subtract(paid);

        return balance.max(ZERO);
    }

    private BigDecimal getTotalPaid(Long feeStructureId) {
        return zeroIfNull(
            paymentRepository.getTotalPaidByFeeStructureId(
                feeStructureId));
    }

    private void validateStudentOwnership(
            FeeStructure structure,
            Long studentId) {

        if (!structure.getStudentId().equals(studentId)) {
            throw new IllegalArgumentException(
                "Fee structure does not belong to this student");
        }
    }

    private FeeStructure getStructure(Long id) {
        return structureRepository.findById(id)
            .orElseThrow(() ->
                new IllegalArgumentException(
                    "Fee structure not found: " + id));
    }

    private BigDecimal zeroIfNull(BigDecimal value) {
        return value == null ? ZERO : value;
    }

    private void validate(FeePayment payment) {

        if (payment == null) {
            throw new IllegalArgumentException(
                "Payment details are required");
        }

        if (payment.getAmount() == null
                || payment.getAmount().compareTo(ZERO) <= 0) {
            throw new IllegalArgumentException(
                "Payment amount must be greater than zero");
        }

        if (payment.getPaymentMethod() == null
                || payment.getPaymentMethod().isBlank()) {
            throw new IllegalArgumentException(
                "Payment method is required");
        }

        if (payment.getStudentId() == null
                || payment.getFeeStructureId() == null) {
            throw new IllegalArgumentException(
                "studentId and feeStructureId are required");
        }
    }
}
