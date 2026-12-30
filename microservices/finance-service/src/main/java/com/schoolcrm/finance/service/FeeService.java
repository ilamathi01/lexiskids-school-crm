package com.schoolcrm.finance.service;

import com.schoolcrm.finance.client.AcademicClient;
import com.schoolcrm.finance.entity.Fee;
import com.schoolcrm.finance.repository.FeeRepository;
import com.schoolcrm.finance.repository.FeePaymentReceiptRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

@Service
public class FeeService {

    private final FeeRepository repository;
    private final AcademicClient academicClient;
    private final FeePaymentReceiptRepository receipts;

    public FeeService(
            FeeRepository repository,
            AcademicClient academicClient,
            FeePaymentReceiptRepository receipts) {
        this.repository = repository;
        this.academicClient = academicClient;
        this.receipts = receipts;
    }

    @Transactional(readOnly = true)
    public List<Fee> getAll() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public Fee getById(Long id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Invalid fee ID");
        }

        return repository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Fee not found: " + id));
    }

    @Transactional(readOnly = true)
    public List<Fee> getByStudent(Long studentId) {
        if (studentId == null || studentId <= 0) {
            throw new IllegalArgumentException("Invalid student ID");
        }

        return repository.findByStudentId(studentId);
    }

    @Transactional
    public Fee create(Fee fee) {

        validate(fee);

        fee.setId(null);

        requireStudent(fee.getStudentId());

        // Payment must be recorded through receipt service.
        fee.setPaidAmount(BigDecimal.ZERO);

        if (fee.getDiscount() == null) {
            fee.setDiscount(BigDecimal.ZERO);
        }

        updateStatus(fee);

        return repository.save(fee);
    }

    @Transactional
    public Fee update(Long id, Fee input) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Invalid fee ID");
        }

        validate(input);

        requireStudent(input.getStudentId());

        Fee fee = repository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Fee not found: " + id));

        if (!Objects.equals(
                fee.getStudentId(),
                input.getStudentId())
                && receipts.existsByFeeId(id)) {

            throw new IllegalArgumentException(
                    "A fee with payment receipts cannot be reassigned.");
        }

        BigDecimal currentPaid =
                fee.getPaidAmount() == null
                        ? BigDecimal.ZERO
                        : fee.getPaidAmount();

        BigDecimal nextDiscount =
                input.getDiscount() == null
                        ? BigDecimal.ZERO
                        : input.getDiscount();

        if (nextDiscount.compareTo(input.getTotalAmount()) > 0
                || input.getTotalAmount()
                .compareTo(currentPaid.add(nextDiscount)) < 0) {

            throw new IllegalArgumentException(
                    "Fee total must cover existing payments and discount.");
        }

        fee.setActivity(input.getActivity());
        fee.setDiscount(nextDiscount);
        fee.setDueDate(input.getDueDate());
        fee.setFeeType(input.getFeeType());
        fee.setTermOrMonth(input.getTermOrMonth());
        fee.setTotalAmount(input.getTotalAmount());
        fee.setStudentId(input.getStudentId());

        // Never trust client-supplied payment amount.
        fee.setPaidAmount(currentPaid);

        updateStatus(fee);

        return repository.save(fee);
    }

    @Transactional
    public void delete(Long id) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Invalid fee ID");
        }

        Fee fee = repository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Fee not found: " + id));

        // Protect historical financial records.
        if (receipts.existsByFeeId(id)) {
            throw new IllegalArgumentException(
                    "A fee with payment receipts cannot be deleted. Archive it instead.");
        }

        repository.delete(fee);
    }

    private void validate(Fee fee) {

        if (fee == null) {
            throw new IllegalArgumentException(
                    "Fee details are required");
        }

        if (fee.getStudentId() == null
                || fee.getStudentId() <= 0) {
            throw new IllegalArgumentException(
                    "Valid student ID is required");
        }

        if (fee.getFeeType() == null
                || fee.getFeeType().isBlank()
                || fee.getFeeType().length() > 100) {
            throw new IllegalArgumentException(
                    "Valid fee type is required");
        }

        if (fee.getTotalAmount() == null
                || fee.getTotalAmount().signum() < 0) {
            throw new IllegalArgumentException(
                    "Total amount cannot be negative");
        }

        if (fee.getTotalAmount().scale() > 2) {
            throw new IllegalArgumentException(
                    "Total amount supports maximum two decimal places");
        }

        if (fee.getPaidAmount() != null
                && (fee.getPaidAmount().signum() < 0
                || fee.getPaidAmount().scale() > 2)) {
            throw new IllegalArgumentException(
                    "Invalid paid amount");
        }

        if (fee.getDiscount() != null
                && (fee.getDiscount().signum() < 0
                || fee.getDiscount().scale() > 2)) {
            throw new IllegalArgumentException(
                    "Invalid discount amount");
        }

        if (fee.getDiscount() != null
                && fee.getDiscount().compareTo(
                        fee.getTotalAmount()) > 0) {
            throw new IllegalArgumentException(
                    "Discount cannot exceed total fee");
        }
    }

    private void requireStudent(Long studentId) {

        if (!academicClient.existsStudent(studentId)) {
            throw new IllegalArgumentException(
                    "Student not found: " + studentId);
        }
    }

    private void updateStatus(Fee fee) {

        BigDecimal paid =
                fee.getPaidAmount() == null
                        ? BigDecimal.ZERO
                        : fee.getPaidAmount();

        BigDecimal discount =
                fee.getDiscount() == null
                        ? BigDecimal.ZERO
                        : fee.getDiscount();

        BigDecimal balance =
                fee.getTotalAmount()
                        .subtract(discount)
                        .subtract(paid);

        if (balance.signum() <= 0) {
            fee.setStatus("PAID");
        } else if (paid.signum() > 0) {
            fee.setStatus("PARTIAL");
        } else {
            fee.setStatus("PENDING");
        }
    }
}
