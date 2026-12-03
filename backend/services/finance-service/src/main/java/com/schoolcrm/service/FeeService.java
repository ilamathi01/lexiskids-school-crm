
package com.schoolcrm.service;

import com.schoolcrm.finance.entity.Fee;
import com.schoolcrm.finance.repository.FeeRepository;
import com.schoolcrm.client.StudentClient;
import com.schoolcrm.finance.repository.FeePaymentRepository;
import com.schoolcrm.finance.repository.FeeStructureRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;

@Service
public class FeeService {

    private final FeeRepository repository;
    private final StudentClient students;
    private final FeePaymentRepository payments;
    private final FeeStructureRepository structures;

    public FeeService(FeeRepository repository, StudentClient students,
                      FeePaymentRepository payments, FeeStructureRepository structures) {
        this.repository = repository;
        this.students = students;
        this.payments = payments;
        this.structures = structures;
    }

    public boolean hasRecordsForStudent(Long studentId) {
        return repository.existsByStudentId(studentId)
                || payments.existsByStudentId(studentId)
                || structures.existsByStudentId(studentId);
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
        if (fee.getPaidAmount() == null) {
            fee.setPaidAmount(BigDecimal.ZERO);
        }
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
        Fee fee = getById(id);
        fee.setActivity(input.getActivity());
        fee.setDiscount(input.getDiscount());
        fee.setDueDate(input.getDueDate());
        fee.setFeeType(input.getFeeType());
        fee.setPaidAmount(input.getPaidAmount());
        fee.setTermOrMonth(input.getTermOrMonth());
        fee.setTotalAmount(input.getTotalAmount());
        fee.setStudentId(input.getStudentId());
        updateStatus(fee);
        return repository.save(fee);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(getById(id));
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
        students.requireStudent(studentId);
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
