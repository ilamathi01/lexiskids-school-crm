
package com.schoolcrm.service;

import com.schoolcrm.entity.Fee;
import com.schoolcrm.repository.FeeRepository;
import com.schoolcrm.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class FeeService {

    private final FeeRepository repository;
    private final StudentRepository studentRepository;

    public FeeService(FeeRepository repository, StudentRepository studentRepository) {
        this.repository = repository;
        this.studentRepository = studentRepository;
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

    public List<Fee> getByFeeType(String feeType) {
        return repository.findByFeeTypeIgnoreCase(feeType);
    }

    public Map<String, Object> getFeeSummary() {
        List<Fee> fees = repository.findAll();
        BigDecimal collected = fees.stream()
            .map(f -> f.getPaidAmount() == null ? BigDecimal.ZERO : f.getPaidAmount())
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal discount = fees.stream()
            .map(f -> f.getDiscount() == null ? BigDecimal.ZERO : f.getDiscount())
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal balance = fees.stream()
            .map(Fee::getBalance)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("collected", collected);
        summary.put("discount", discount);
        summary.put("balance", balance);
        summary.put("totalRecords", fees.size());
        return summary;
    }

    @Transactional
    public Fee create(Fee fee) {
        fee.setId(null);
        enrichStudentInfo(fee);
        validate(fee);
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
        Fee fee = getById(id);
        fee.setActivity(input.getActivity());
        fee.setDiscount(input.getDiscount());
        fee.setDueDate(input.getDueDate());
        fee.setFeeType(input.getFeeType());
        fee.setPaidAmount(input.getPaidAmount());
        fee.setTermOrMonth(input.getTermOrMonth());
        fee.setTotalAmount(input.getTotalAmount());
        fee.setStudentId(input.getStudentId());
        if (input.getStudentName() != null) {
            fee.setStudentName(input.getStudentName());
        }
        if (input.getClassName() != null) {
            fee.setClassName(input.getClassName());
        }
        enrichStudentInfo(fee);
        validate(fee);
        updateStatus(fee);
        return repository.save(fee);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(getById(id));
    }

    private void enrichStudentInfo(Fee fee) {
        if (fee.getStudentId() != null && (fee.getStudentName() == null || fee.getClassName() == null)) {
            studentRepository.findById(fee.getStudentId()).ifPresent(s -> {
                if (fee.getStudentName() == null) {
                    fee.setStudentName(s.getStudentName());
                }
                if (fee.getClassName() == null) {
                    fee.setClassName(s.getClassName());
                }
            });
        }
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

    private void updateStatus(Fee fee) {
        BigDecimal total = fee.getTotalAmount() == null ? BigDecimal.ZERO : fee.getTotalAmount();
        BigDecimal paid = fee.getPaidAmount() == null ? BigDecimal.ZERO : fee.getPaidAmount();
        BigDecimal discount = fee.getDiscount() == null ? BigDecimal.ZERO : fee.getDiscount();
        BigDecimal balance = total.subtract(discount).subtract(paid);

        if (balance.signum() <= 0) {
            fee.setStatus("Paid");
        } else if (paid.signum() > 0) {
            fee.setStatus("Partial");
        } else {
            fee.setStatus("Pending");
        }
    }
}
