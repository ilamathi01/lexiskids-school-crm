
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
import java.util.Objects;

@Service
public class FeePaymentService {

    private static final BigDecimal ZERO = BigDecimal.ZERO;

    private final FeePaymentRepository paymentRepository;
    private final FeeStructureRepository structureRepository;
    private final ReportEventPublisher reportEventPublisher;

    public FeePaymentService(
            FeePaymentRepository paymentRepository,
            FeeStructureRepository structureRepository,
            ReportEventPublisher reportEventPublisher) {

        this.paymentRepository = paymentRepository;
        this.structureRepository = structureRepository;
        this.reportEventPublisher = reportEventPublisher;
    }

    @Transactional(readOnly = true)
    public List<FeePayment> getAll() {
        return paymentRepository.findAll();
    }

    @Transactional(readOnly = true)
    public FeePayment getById(Long id) {
        validateId(id);

        return paymentRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Payment not found: " + id));
    }

    @Transactional(readOnly = true)
    public List<FeePayment> getByStudent(Long studentId) {
        validateId(studentId);
        return paymentRepository.findByStudentId(studentId);
    }

    @Transactional(readOnly = true)
    public List<FeePayment> getByFeeStructure(Long feeStructureId) {
        validateId(feeStructureId);
        return paymentRepository.findByFeeStructureId(feeStructureId);
    }

    @Transactional
    public FeePayment create(FeePayment payment) {

        validate(payment);

        payment.setId(null);

        FeeStructure structure =
                getStructureForUpdate(payment.getFeeStructureId());

        validateStudentOwnership(
                structure,
                payment.getStudentId());

        BigDecimal alreadyPaid =
                getTotalPaid(payment.getFeeStructureId());

        BigDecimal balance =
                calculateRemainingBalance(structure, alreadyPaid);

        if (payment.getAmount().compareTo(balance) > 0) {
            throw new IllegalArgumentException(
                    "Payment exceeds remaining balance: " + balance);
        }

        if (payment.getPaymentDate() == null) {
            payment.setPaymentDate(LocalDateTime.now());
        }

        FeePayment saved = paymentRepository.save(payment);

        reportEventPublisher.publish();

        return saved;
    }

    @Transactional
    public FeePayment update(Long id, FeePayment input) {

        validateId(id);
        validate(input);

        FeePayment current = getById(id);

        FeeStructure structure =
                getStructureForUpdate(input.getFeeStructureId());

        validateStudentOwnership(
                structure,
                input.getStudentId());

        BigDecimal alreadyPaid;

        if (Objects.equals(
                current.getFeeStructureId(),
                input.getFeeStructureId())) {

            BigDecimal totalPaid =
                    getTotalPaid(current.getFeeStructureId());

            alreadyPaid = totalPaid.subtract(current.getAmount());

        } else {

            alreadyPaid =
                    getTotalPaid(input.getFeeStructureId());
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

        FeePayment saved = paymentRepository.save(current);

        reportEventPublisher.publish();

        return saved;
    }

    @Transactional
    public void delete(Long id) {

        FeePayment payment = getById(id);

        paymentRepository.delete(payment);

        reportEventPublisher.publish();
    }

    @Transactional(readOnly = true)
    public BigDecimal getPaidAmount(Long feeStructureId) {

        validateId(feeStructureId);
        getStructure(feeStructureId);

        return getTotalPaid(feeStructureId);
    }

    @Transactional(readOnly = true)
    public BigDecimal getBalance(Long feeStructureId) {

        validateId(feeStructureId);

        FeeStructure structure = getStructure(feeStructureId);

        BigDecimal paid = getTotalPaid(feeStructureId);

        return calculateRemainingBalance(structure, paid);
    }

    private BigDecimal calculateRemainingBalance(
            FeeStructure structure,
            BigDecimal alreadyPaid) {

        BigDecimal totalFee = structure.getAmount();
        BigDecimal discount = zeroIfNull(
                structure.getDiscount());
        BigDecimal paid = zeroIfNull(alreadyPaid);

        if (totalFee == null
                || totalFee.compareTo(ZERO) < 0) {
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

        BigDecimal payableAmount =
                totalFee.subtract(discount);

        BigDecimal balance =
                payableAmount.subtract(paid);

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

        if (!Objects.equals(
                structure.getStudentId(),
                studentId)) {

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

    private FeeStructure getStructureForUpdate(Long id) {

        return structureRepository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Fee structure not found: " + id));
    }

    private BigDecimal zeroIfNull(BigDecimal value) {
        return value == null ? ZERO : value;
    }

    private void validateId(Long id) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    "Valid ID is required");
        }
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
