
package com.schoolcrm.service;

import com.schoolcrm.entity.Staff;
import com.schoolcrm.repository.StaffRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class StaffService {

    private final StaffRepository staffRepository;

    public StaffService(StaffRepository staffRepository) {
        this.staffRepository = staffRepository;
    }

    @Transactional(readOnly = true)
    public List<Staff> getAllStaff() {
        return staffRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Staff getStaffById(Long id) {
        return staffRepository.findById(id)
                .orElseThrow(() ->
                    new RuntimeException("Staff not found: " + id));
    }

    @Transactional(readOnly = true)
    public List<Staff> searchByName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Name is required");
        }
        return staffRepository.findByNameContainingIgnoreCase(name.trim());
    }

    @Transactional(readOnly = true)
    public List<Staff> getByRole(String role) {
        return staffRepository.findByRoleIgnoreCase(role);
    }

    @Transactional(readOnly = true)
    public List<Staff> getByActiveStatus(Integer active) {
        if (active == null || (active != 0 && active != 1)) {
            throw new IllegalArgumentException(
                    "Active must be 1 or 0");
        }
        return staffRepository.findByActive(active);
    }

    @Transactional
    public Staff createStaff(Staff staff) {
        validate(staff);
        staff.setId(null);

        if (staff.getActive() == null) {
            staff.setActive(1);
        }

        if (staff.getJoinDate() == null) {
            staff.setJoinDate(LocalDate.now());
        }

        return staffRepository.save(staff);
    }

    @Transactional
    public Staff updateStaff(Long id, Staff updated) {
        Staff existing = getStaffById(id);
        validate(updated);

        existing.setName(updated.getName().trim());
        existing.setEmail(updated.getEmail());
        existing.setPhone(updated.getPhone());
        existing.setRole(updated.getRole());
        existing.setSalary(updated.getSalary());
        existing.setJoinDate(updated.getJoinDate());
        existing.setActive(updated.getActive());

        return staffRepository.save(existing);
    }

    @Transactional
    public Staff changeActiveStatus(Long id, Integer active) {
        if (active == null || (active != 0 && active != 1)) {
            throw new IllegalArgumentException(
                    "Active must be 1 or 0");
        }

        Staff existing = getStaffById(id);
        existing.setActive(active);
        return staffRepository.save(existing);
    }

    @Transactional
    public void deleteStaff(Long id) {
        Staff existing = getStaffById(id);
        staffRepository.delete(existing);
    }

    private void validate(Staff staff) {
        if (staff.getName() == null || staff.getName().isBlank()) {
            throw new IllegalArgumentException("Staff name is required");
        }

        if (staff.getSalary() != null
                && staff.getSalary().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    "Salary cannot be negative");
        }

        if (staff.getActive() != null
                && staff.getActive() != 0
                && staff.getActive() != 1) {
            throw new IllegalArgumentException(
                    "Active must be 1 or 0");
        }
    }
}
