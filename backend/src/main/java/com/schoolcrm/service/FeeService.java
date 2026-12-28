
package com.schoolcrm.service;

import com.schoolcrm.entity.Fee;
import com.schoolcrm.repository.FeeRepository;
import com.schoolcrm.repository.FeePaymentReceiptRepository;
import com.schoolcrm.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;

@Service
public class FeeService {

    private final FeeRepository repository;
    private final StudentRepository students;
    private final FeePaymentReceiptRepository receipts;

    public FeeService(FeeRepository repository, StudentRepository students,
            FeePaymentReceiptRepository receipts) {
        this.repository = repository;
        this.students = students;
        this.receipts = receipts;
    }

    public List<Fee> getAll() {
        return repository.findAll();
    }

    public Fee getById(Long id) {
        return repository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Fee not found: " + id));
    }

    public List<Fee> getByStudent(Long studentId) {
        return repository.findByStudentId(studentId);
    }

    @Transactional
    public Fee create(Fee fee) {
        fee.setId(null);
        validate(fee);
        requireStudent(fee.getStudentId());
        // Payments are recorded only through FeeReceiptService so every paid
        // balance has an immutable receipt row.
        fee.setPaidAmount(BigDecimal.ZERO);
        if (fee.getDiscount() == null) {
            fee.setDiscount(BigDecimal.ZERO);
        }
        updateStatus(fee);
        return repository.save(fee);
    }

    @Transactional
    public Fee update(Long id, Fee input) {
        validate(input);
        requireStudent(input.getStudentId());
        Fee fee = repository.findByIdForUpdate(id)
            .orElseThrow(() -> new IllegalArgumentException("Fee not found: " + id));
        if (!java.util.Objects.equals(fee.getStudentId(), input.getStudentId()) && receipts.existsByFeeId(id)) {
            throw new IllegalArgumentException("A fee with payment receipts cannot be reassigned to another student.");
        }
        BigDecimal currentPaid = fee.getPaidAmount() == null ? BigDecimal.ZERO : fee.getPaidAmount();
        BigDecimal nextDiscount = input.getDiscount() == null ? BigDecimal.ZERO : input.getDiscount();
        if (nextDiscount.signum() < 0 || nextDiscount.compareTo(input.getTotalAmount()) > 0
                || input.getTotalAmount().compareTo(currentPaid.add(nextDiscount)) < 0) {
            throw new IllegalArgumentException("Fee total must cover existing payments and discount.");
        }
        fee.setActivity(input.getActivity());
        fee.setDiscount(nextDiscount);
        fee.setDueDate(input.getDueDate());
        fee.setFeeType(input.getFeeType());
        // Ignore client-supplied paidAmount: only a persisted receipt can change it.
        fee.setPaidAmount(currentPaid);
        fee.setTermOrMonth(input.getTermOrMonth());
        fee.setTotalAmount(input.getTotalAmount());
        fee.setStudentId(input.getStudentId());
        updateStatus(fee);
        return repository.save(fee);
    }

    @Transactional
    public void delete(Long id) {
        Fee fee = repository.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Fee not found: " + id));
        if (receipts.existsByFeeId(id)) {
            throw new IllegalArgumentException("A fee with payment receipts cannot be deleted. Archive it instead.");
        }
        repository.delete(fee);
    }

    private void validate(Fee fee) {
        if (fee.getStudentId() == null
                || fee.getFeeType() == null || fee.getFeeType().isBlank()
                || fee.getTotalAmount() == null
                || fee.getTotalAmount().signum() < 0) {
            throw new IllegalArgumentException(
                "studentId, feeType and non-negative totalAmount are required");
        }
        if (fee.getPaidAmount() != null && fee.getPaidAmount().signum() < 0) {
            throw new IllegalArgumentException("paidAmount cannot be negative");
        }
        if (fee.getDiscount() != null && fee.getDiscount().signum() < 0) {
            throw new IllegalArgumentException("discount cannot be negative");
        }
    }

    private void requireStudent(Long studentId) {
        students.findByIdForUpdate(studentId)
                .orElseThrow(() -> new IllegalArgumentException("Student not found: " + studentId));
    }

    private void updateStatus(Fee fee) {
        BigDecimal paid = fee.getPaidAmount() == null
            ? BigDecimal.ZERO : fee.getPaidAmount();
        BigDecimal discount = fee.getDiscount() == null
            ? BigDecimal.ZERO : fee.getDiscount();
        BigDecimal balance = fee.getTotalAmount().subtract(discount).subtract(paid);

        if (balance.signum() <= 0) {
            fee.setStatus("PAID");
        } else if (paid.signum() > 0) {
            fee.setStatus("PARTIAL");
        } else {
            fee.setStatus("PENDING");
        }
    }
}
