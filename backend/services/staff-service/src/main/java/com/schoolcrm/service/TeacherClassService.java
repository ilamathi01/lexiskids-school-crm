
package com.schoolcrm.service;

import com.schoolcrm.staff.entity.TeacherClass;
import com.schoolcrm.staff.repository.TeacherClassRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TeacherClassService {

    private final TeacherClassRepository teacherClassRepository;

    public TeacherClassService(
            TeacherClassRepository teacherClassRepository) {
        this.teacherClassRepository = teacherClassRepository;
    }

    @Transactional(readOnly = true)
    public List<TeacherClass> getAssignedClasses(Long staffId) {

        if (staffId == null) {
            throw new IllegalArgumentException(
                    "Teacher staff ID is required");
        }

        return teacherClassRepository.findByStaffId(staffId);
    }

    @Transactional(readOnly = true)
    public boolean isClassAssigned(
            Long staffId, Long classId) {

        if (staffId == null || classId == null) {
            return false;
        }

        return teacherClassRepository.findByStaffId(staffId)
                .stream()
                .anyMatch(assignment ->
                        classId.equals(assignment.getClassId()));
    }
}
