
package com.schoolcrm.service;

import com.schoolcrm.staff.entity.Staff;
import com.schoolcrm.exception.StaffNotFoundException;
import com.schoolcrm.exception.DuplicateEmailException;
import com.schoolcrm.exception.StaffInUseException;
import com.schoolcrm.staff.repository.SalaryRepository;
import com.schoolcrm.staff.repository.StaffRepository;
import com.schoolcrm.staff.repository.TeacherClassRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class StaffService {

    private final StaffRepository staffRepository;
    private final SalaryRepository salaryRepository;
    private final TeacherClassRepository teacherClassRepository;

    public StaffService(StaffRepository staffRepository, SalaryRepository salaryRepository,
                        TeacherClassRepository teacherClassRepository) {
        this.staffRepository = staffRepository;
        this.salaryRepository = salaryRepository;
        this.teacherClassRepository = teacherClassRepository;
    }

    @Transactional(readOnly = true)
    public long count() {
        return staffRepository.count();
    }

    @Transactional(readOnly = true)
    public List<Staff> getAllStaff() {
        return staffRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Staff getStaffById(Long id) {
        return staffRepository.findById(id)
                .orElseThrow(() -> new StaffNotFoundException(id));
    }

    @Transactional(readOnly = true)
    public List<Staff> searchByName(String name) {

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException(
                    "Search name is required");
        }

        return staffRepository
                .findByNameContainingIgnoreCase(name.trim());
    }

    @Transactional(readOnly = true)
    public List<Staff> getByRole(String role) {

        if (role == null || role.isBlank()) {
            throw new IllegalArgumentException(
                    "Role is required");
        }

        return staffRepository.findByRoleIgnoreCase(role.trim());
    }

    @Transactional(readOnly = true)
    public List<Staff> getByActiveStatus(Integer active) {

        validateActive(active);

        return staffRepository.findByActive(active);
    }

    @Transactional
    public Staff createStaff(Staff staff) {

        staff.setId(null);

        staff.setStaffCode(
                staff.getStaffCode().trim().toUpperCase()
        );

        staff.setName(staff.getName().trim());

        normalizeEmail(staff);

        validateDuplicateStaffCode(staff.getStaffCode());

        validateDuplicateEmail(staff.getEmail());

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

        updated.setName(updated.getName().trim());

        normalizeEmail(updated);

        if (staffRepository.existsByStaffCodeIgnoreCaseAndIdNot(
                updated.getStaffCode(), id)) {

            throw new IllegalArgumentException(
                    "Staff code already exists");
        }

        if (updated.getEmail() != null &&
                staffRepository.existsByEmailIgnoreCaseAndIdNot(
                        updated.getEmail(), id)) {

            throw new DuplicateEmailException(
                    updated.getEmail());
        }

        existing.setStaffCode(
                updated.getStaffCode().trim().toUpperCase()
        );

        existing.setName(updated.getName());
        existing.setEmail(updated.getEmail());
        existing.setPhone(updated.getPhone());
        existing.setRole(updated.getRole());
        existing.setDesignation(updated.getDesignation());
        existing.setDepartment(updated.getDepartment());
        existing.setAddress(updated.getAddress());
        existing.setEmergencyContact(
                updated.getEmergencyContact());
        existing.setDateOfBirth(updated.getDateOfBirth());
        existing.setJoinDate(updated.getJoinDate());
        existing.setEmploymentType(updated.getEmploymentType());
        if (updated.getPhotoPath() != null) existing.setPhotoPath(updated.getPhotoPath());
        if (updated.getDocumentsJson() != null) existing.setDocumentsJson(updated.getDocumentsJson());
        if (updated.getGender() != null) existing.setGender(updated.getGender());
        if (updated.getQualification() != null) existing.setQualification(updated.getQualification());
        if (updated.getAllowances() != null) existing.setAllowances(updated.getAllowances());
        if (updated.getBonus() != null) existing.setBonus(updated.getBonus());
        if (updated.getAdvance() != null) existing.setAdvance(updated.getAdvance());
        if (updated.getLeaveDeduction() != null) existing.setLeaveDeduction(updated.getLeaveDeduction());
        if (updated.getOtherDeduction() != null) existing.setOtherDeduction(updated.getOtherDeduction());
        if (updated.getBankName() != null) existing.setBankName(updated.getBankName());
        if (updated.getBankAccount() != null) existing.setBankAccount(updated.getBankAccount());
        if (updated.getIfsc() != null) existing.setIfsc(updated.getIfsc());
        if (updated.getNotes() != null) existing.setNotes(updated.getNotes());
        existing.setMonthlySalary(updated.getMonthlySalary());
        existing.setActive(updated.getActive());

        return existing;
    }

    @Transactional
    public Staff changeActiveStatus(Long id, Integer active) {

        validateActive(active);

        Staff existing = getStaffById(id);

        existing.setActive(active);

        return existing;
    }

    @Transactional
    public void deleteStaff(Long id) {

        Staff existing = staffRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new StaffNotFoundException(id));

        if (salaryRepository.existsByStaffId(id) || salaryRepository.existsPayslipsByStaffId(id)
                || teacherClassRepository.existsByStaffId(id) || staffRepository.hasAttendance(id)) {
            throw new StaffInUseException();
        }
        staffRepository.delete(existing);
    }

    private void normalizeEmail(Staff staff) {

        if (staff.getEmail() != null) {
            staff.setEmail(
                    staff.getEmail().trim().toLowerCase()
            );
        }
    }

    private void validateDuplicateEmail(String email) {

        if (email != null &&
                staffRepository.existsByEmailIgnoreCase(email)) {

            throw new DuplicateEmailException(email);
        }
    }

    private void validateDuplicateStaffCode(String code) {

        if (staffRepository.existsByStaffCodeIgnoreCase(code)) {

            throw new IllegalArgumentException(
                    "Staff code already exists");
        }
    }

    private void validateActive(Integer active) {

        if (active == null || (active != 0 && active != 1)) {
            throw new IllegalArgumentException(
                    "Active status must be 0 or 1");
        }
    }
}
