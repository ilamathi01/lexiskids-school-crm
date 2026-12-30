
package com.schoolcrm.hr.service;

import com.schoolcrm.hr.entity.Salary;
import com.schoolcrm.common.exception.ResourceNotFoundException;
import com.schoolcrm.hr.repository.SalaryRepository;
import com.schoolcrm.hr.repository.StaffRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Month;
import java.util.List;
import java.util.Locale;

@Service
public class SalaryService {

    private final SalaryRepository salaryRepository;
    private final StaffRepository staffRepository;

    public SalaryService(
        SalaryRepository salaryRepository,
        StaffRepository staffRepository
    ) {
        this.salaryRepository = salaryRepository;
        this.staffRepository = staffRepository;
    }

    public List<Salary> getAllSalaries() {
        return salaryRepository.findAll();
    }

    public Salary getSalaryById(Long id) {
        return salaryRepository.findById(id)
            .orElseThrow(() ->
                new ResourceNotFoundException("Salary record", "id", id)
            );
    }

    public List<Salary> getSalariesByStaff(Long staffId) {
        return salaryRepository.findByStaffId(staffId);
    }

    public List<Salary> getSalariesByYear(Integer year) {
        return salaryRepository.findByYear(year);
    }

    public List<Salary> getSalariesByMonth(String month) {
        return salaryRepository.findByMonthIgnoreCase(month);
    }

    public List<Salary> getSalariesByStatus(String status) {
        return salaryRepository.findByPaymentStatusIgnoreCase(status);
    }

    @Transactional
    public Salary createSalary(Salary salary) {
        validateSalary(salary);
        validateStaff(salary.getStaffId());
        validateMonthAndYear(salary);

        salaryRepository.findByStaffIdAndMonthIgnoreCaseAndYear(
            salary.getStaffId(),
            salary.getMonth(),
            salary.getYear()
        ).ifPresent(existing -> {
            throw new IllegalArgumentException(
                "Salary record already exists for this staff member and month"
            );
        });

        calculateNetSalary(salary);

        if (salary.getPaymentStatus() == null
                || salary.getPaymentStatus().isBlank()) {
            salary.setPaymentStatus("PENDING");
        }

        salary.setPaymentDate(null);

        return salaryRepository.save(salary);
    }

    @Transactional
    public Salary updateSalary(Long id, Salary updatedSalary) {
        Salary existing = getSalaryById(id);

        validateSalary(updatedSalary);
        validateStaff(updatedSalary.getStaffId());
        validateMonthAndYear(updatedSalary);

        salaryRepository.findByStaffIdAndMonthIgnoreCaseAndYear(
            updatedSalary.getStaffId(),
            updatedSalary.getMonth(),
            updatedSalary.getYear()
        ).ifPresent(duplicate -> {
            if (!duplicate.getId().equals(id)) {
                throw new IllegalArgumentException(
                    "Salary record already exists for this staff member and month"
                );
            }
        });

        existing.setStaffId(updatedSalary.getStaffId());
        existing.setMonth(updatedSalary.getMonth());
        existing.setYear(updatedSalary.getYear());
        existing.setBaseSalary(updatedSalary.getBaseSalary());
        existing.setAdvance(defaultAmount(updatedSalary.getAdvance()));
        existing.setBonus(defaultAmount(updatedSalary.getBonus()));
        existing.setDeductions(defaultAmount(updatedSalary.getDeductions()));
        existing.setAttendanceDays(updatedSalary.getAttendanceDays());
        existing.setLeaveDays(updatedSalary.getLeaveDays());

        calculateNetSalary(existing);

        // Preserve existing payment status and payment date.
        return salaryRepository.save(existing);
    }

    @Transactional
    public Salary markAsPaid(Long id, LocalDate paymentDate) {
        Salary salary = getSalaryById(id);

        if (paymentDate == null) {
            paymentDate = LocalDate.now();
        }

        salary.setPaymentDate(paymentDate);
        salary.setPaymentStatus("PAID");

        return salaryRepository.save(salary);
    }

    @Transactional
    public Salary markAsPending(Long id) {
        Salary salary = getSalaryById(id);
        salary.setPaymentStatus("PENDING");
        salary.setPaymentDate(null);
        return salaryRepository.save(salary);
    }

    @Transactional
    public void deleteSalary(Long id) {
        Salary salary = getSalaryById(id);
        salaryRepository.delete(salary);
    }

    private void validateStaff(Long staffId) {
        if (staffId == null
                || !staffRepository.existsById(staffId)) {
            throw new IllegalArgumentException(
                "Valid staffId is required"
            );
        }
    }

    private void validateMonthAndYear(Salary salary) {
        if (salary.getMonth() == null
                || salary.getMonth().isBlank()) {
            throw new IllegalArgumentException("Month is required");
        }

        if (salary.getYear() == null
                || salary.getYear() < 2000
                || salary.getYear() > 2200) {
            throw new IllegalArgumentException("Valid year is required");
        }

        salary.setMonth(normalizeMonth(salary.getMonth(), salary.getYear()));
    }

    private String normalizeMonth(String rawMonth, int year) {
        String trimmed = rawMonth.trim();
        if (trimmed.matches("^\\d{4}-\\d{2}$")) {
            return trimmed;
        }
        if (trimmed.matches("^\\d{1,2}$")) {
            int num = Integer.parseInt(trimmed);
            if (num >= 1 && num <= 12) {
                return String.format(Locale.ROOT, "%04d-%02d", year, num);
            }
        }
        for (Month m : Month.values()) {
            if (m.name().equalsIgnoreCase(trimmed)
                    || m.name().substring(0, 3).equalsIgnoreCase(trimmed)) {
                return String.format(Locale.ROOT, "%04d-%02d", year, m.getValue());
            }
        }
        return trimmed;
    }

    private void validateSalary(Salary salary) {
        if (salary == null || salary.getBaseSalary() == null
                || salary.getBaseSalary().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                "Base salary must be zero or greater"
            );
        }

        validateNonNegative(salary.getAdvance(), "Advance");
        validateNonNegative(salary.getBonus(), "Bonus");
        validateNonNegative(salary.getDeductions(), "Deductions");

        if (salary.getAttendanceDays() != null
                && salary.getAttendanceDays() < 0) {
            throw new IllegalArgumentException(
                "Attendance days cannot be negative"
            );
        }

        if (salary.getLeaveDays() != null
                && salary.getLeaveDays() < 0) {
            throw new IllegalArgumentException(
                "Leave days cannot be negative"
            );
        }
    }

    private void validateNonNegative(BigDecimal value, String field) {
        if (value != null && value.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                field + " cannot be negative"
            );
        }
    }

    private BigDecimal defaultAmount(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private void calculateNetSalary(Salary salary) {
        BigDecimal base = defaultAmount(salary.getBaseSalary());
        BigDecimal bonus = defaultAmount(salary.getBonus());
        BigDecimal deductions = defaultAmount(salary.getDeductions());
        BigDecimal advance = defaultAmount(salary.getAdvance());

        BigDecimal net = base.add(bonus)
            .subtract(deductions)
            .subtract(advance);

        if (net.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                "Net salary cannot be negative"
            );
        }

        salary.setAdvance(advance);
        salary.setBonus(bonus);
        salary.setDeductions(deductions);
        salary.setNetSalary(net);
    }
}
