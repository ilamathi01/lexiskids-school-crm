
package com.schoolcrm.service;

import com.schoolcrm.entity.FeePayment;
import com.schoolcrm.entity.FeeStructure;
import com.schoolcrm.repository.FeePaymentRepository;
import com.schoolcrm.repository.FeeStructureRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class FeePaymentService {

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

        FeeStructure structure = getStructure(payment.getFeeStructureId());

        if (!structure.getStudentId().equals(payment.getStudentId())) {
            throw new IllegalArgumentException(
                "Fee structure does not belong to this student");
        }

        BigDecimal alreadyPaid =
            paymentRepository.getTotalPaidByFeeStructureId(
                payment.getFeeStructureId());

        BigDecimal balance = structure.getAmount()
            .subtract(zeroIfNull(structure.getDiscount()))
            .subtract(alreadyPaid);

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

        FeeStructure structure = getStructure(input.getFeeStructureId());

        if (!structure.getStudentId().equals(input.getStudentId())) {
            throw new IllegalArgumentException(
                "Fee structure does not belong to this student");
        }

        BigDecimal totalPaid =
            paymentRepository.getTotalPaidByFeeStructureId(
                current.getFeeStructureId());

        BigDecimal paidExcludingCurrent = totalPaid.subtract(current.getAmount());

        if (current.getFeeStructureId().equals(input.getFeeStructureId())) {
            BigDecimal balance = structure.getAmount()
                .subtract(zeroIfNull(structure.getDiscount()))
                .subtract(paidExcludingCurrent);

            if (input.getAmount().compareTo(balance) > 0) {
                throw new IllegalArgumentException(
                    "Payment exceeds remaining balance: " + balance);
            }
        } else {
            BigDecimal targetPaid =
                paymentRepository.getTotalPaidByFeeStructureId(
                    input.getFeeStructureId());

            BigDecimal targetBalance = structure.getAmount()
                .subtract(zeroIfNull(structure.getDiscount()))
                .subtract(targetPaid);

            if (input.getAmount().compareTo(targetBalance) > 0) {
                throw new IllegalArgumentException(
                    "Payment exceeds remaining balance: " + targetBalance);
            }
        }

        current.setAmount(input.getAmount());
        current.setNotes(input.getNotes());
        current.setPaymentDate(input.getPaymentDate() == null
            ? LocalDateTime.now() : input.getPaymentDate());
        current.setPaymentMethod(input.getPaymentMethod());
        current.setReceiptNumber(input.getReceiptNumber());
        current.setTransactionReference(input.getTransactionReference());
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
        return paymentRepository.getTotalPaidByFeeStructureId(feeStructureId);
    }

    public BigDecimal getBalance(Long feeStructureId) {
        FeeStructure structure = getStructure(feeStructureId);
        BigDecimal paid =
            paymentRepository.getTotalPaidByFeeStructureId(feeStructureId);

        return structure.getAmount()
            .subtract(zeroIfNull(structure.getDiscount()))
            .subtract(paid);
    }

    private FeeStructure getStructure(Long id) {
        return structureRepository.findById(id)
            .orElseThrow(() ->
                new IllegalArgumentException("Fee structure not found: " + id));
    }

    private BigDecimal zeroIfNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private void validate(FeePayment payment) {
        if (payment.getAmount() == null
                || payment.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                "Payment amount must be greater than zero");
        }

        if (payment.getPaymentMethod() == null
                || payment.getPaymentMethod().isBlank()) {
            throw new IllegalArgumentException("Payment method is required");
        }

        if (payment.getStudentId() == null
                || payment.getFeeStructureId() == null) {
            throw new IllegalArgumentException(
                "studentId and feeStructureId are required");
        }
    }
}
