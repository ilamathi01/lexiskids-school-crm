
package com.schoolcrm.service;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.entity.Parent;
import com.schoolcrm.entity.SchoolClass;
import com.schoolcrm.entity.Student;
import com.schoolcrm.entity.TeacherClass;

import com.schoolcrm.repository.ClassRepository;
import com.schoolcrm.repository.ParentRepository;
import com.schoolcrm.repository.StudentRepository;
import com.schoolcrm.repository.TeacherClassRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class StudentService {

    private final StudentRepository studentRepository;
    private final ParentRepository parentRepository;
    private final ClassRepository classRepository;
    private final TeacherClassRepository teacherClassRepository;

    public StudentService(
            StudentRepository studentRepository,
            ParentRepository parentRepository,
            ClassRepository classRepository,
            TeacherClassRepository teacherClassRepository) {

        this.studentRepository = studentRepository;
        this.parentRepository = parentRepository;
        this.classRepository = classRepository;
        this.teacherClassRepository = teacherClassRepository;
    }

    // Create a student
    @Transactional
    public Student addStudent(Student student) {

        validateStudentName(student);

        if (student.getStatus() == null
                || student.getStatus().isBlank()) {
            student.setStatus("Active");
        }

        if (student.getJoiningDate() == null) {
            student.setJoiningDate(LocalDate.now());
        }

        if (student.getDaycare() == null) {
            student.setDaycare(false);
        }

        if (student.getParentName() != null
                && !student.getParentName().isBlank()
                && student.getParentId() == null) {

            Parent parent = new Parent();
            parent.setName(student.getParentName().trim());
            parent.setPhone(student.getPhone());
            parent.setWhatsappNumber(student.getWhatsapp());

            Parent savedParent = parentRepository.save(parent);
            student.setParentId(savedParent.getId());
        }

        return studentRepository.save(student);
    }

    // Create a student with a parent
    @Transactional
    public Student addStudent(Student student, Parent parent) {

        validateStudentName(student);

        if (parent == null) {
            throw new IllegalArgumentException(
                    "Parent details are required");
        }

        if (parent.getName() == null
                || parent.getName().isBlank()) {
            throw new IllegalArgumentException(
                    "Parent name is required");
        }

        if (student.getStatus() == null
                || student.getStatus().isBlank()) {
            student.setStatus("Active");
        }

        if (student.getJoiningDate() == null) {
            student.setJoiningDate(LocalDate.now());
        }

        if (student.getDaycare() == null) {
            student.setDaycare(false);
        }

        Parent savedParent = parentRepository.save(parent);

        student.setParentId(savedParent.getId());
        student.setParentName(savedParent.getName());
        student.setPhone(savedParent.getPhone());

        if (savedParent.getWhatsappNumber() != null) {
            student.setWhatsapp(savedParent.getWhatsappNumber());
        }

        return studentRepository.save(student);
    }

    // Update a student using the request DTO
    @Transactional
    public Student updateStudent(Long id, StudentRequest request) {

        if (id == null) {
            throw new IllegalArgumentException(
                    "Student ID is required");
        }

        if (request == null) {
            throw new IllegalArgumentException(
                    "Student update request is required");
        }

        Student student = getStudentById(id);

        if (request.getStudentName() != null) {
            if (request.getStudentName().isBlank()) {
                throw new IllegalArgumentException(
                        "Student name cannot be blank");
            }
            student.setStudentName(request.getStudentName().trim());
        }

        if (request.getClassName() != null) {
            student.setClassName(request.getClassName());
        }

        if (request.getDateOfBirth() != null) {
            student.setDateOfBirth(request.getDateOfBirth());
        }

        if (request.getJoiningDate() != null) {
            student.setJoiningDate(request.getJoiningDate());
        }

        if (request.getStatus() != null
                && !request.getStatus().isBlank()) {
            student.setStatus(request.getStatus());
        }

        if (request.getParentName() != null) {
            student.setParentName(request.getParentName());
        }

        if (request.getPhone() != null) {
            student.setPhone(request.getPhone());
        }

        if (request.getWhatsapp() != null) {
            student.setWhatsapp(request.getWhatsapp());
        }

        if (request.getEmergencyContact() != null) {
            student.setEmergencyContact(
                    request.getEmergencyContact());
        }

        if (request.getDaycare() != null) {
            student.setDaycare(request.getDaycare());
        }

        if (request.getDocuments() != null) {
            student.setDocuments(request.getDocuments());
        }

        if (request.getActivities() != null) {
            student.setActivities(request.getActivities());
        }

        return studentRepository.save(student);
    }

    // Delete a student
    @Transactional
    public void deleteStudent(Long id) {
        Student student = getStudentById(id);
        studentRepository.delete(student);
    }

    // Retrieve all students
    @Transactional(readOnly = true)
    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    // Retrieve one student
    @Transactional(readOnly = true)
    public Student getStudentById(Long id) {

        if (id == null) {
            throw new IllegalArgumentException(
                    "Student ID is required");
        }

        return studentRepository.findById(id)
                .orElseThrow(() ->
                        new StudentNotFoundException(
                                "Student not found: " + id));
    }

    // Retrieve students by parent
    @Transactional(readOnly = true)
    public List<Student> getStudentsByParentId(Long parentId) {

        if (parentId == null) {
            throw new IllegalArgumentException(
                    "Parent ID is required");
        }

        if (!parentRepository.existsById(parentId)) {
            throw new ParentNotFoundException(
                    "Parent not found: " + parentId);
        }

        return studentRepository.findByParentId(parentId);
    }

    // Search students by name
    @Transactional(readOnly = true)
    public List<Student> searchStudentsByName(String name) {

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException(
                    "Student name search value is required");
        }

        return studentRepository
                .findByStudentNameContainingIgnoreCase(name.trim());
    }

    // Retrieve students by class
    @Transactional(readOnly = true)
    public List<Student> getStudentsByClass(String className) {

        if (className == null || className.isBlank()) {
            throw new IllegalArgumentException(
                    "Class name is required");
        }

        return studentRepository
                .findByClassNameIgnoreCase(className.trim());
    }

    // Retrieve students by status
    @Transactional(readOnly = true)
    public List<Student> getStudentsByStatus(String status) {

        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException(
                    "Student status is required");
        }

        return studentRepository
                .findByStatusIgnoreCase(status.trim());
    }

    // Retrieve students from a teacher's assigned classes
    @Transactional(readOnly = true)
    public List<Student> getStudentsForTeacher(Long staffId) {

        if (staffId == null) {
            throw new IllegalArgumentException(
                    "Teacher staff ID is required");
        }

        List<Long> classIds = teacherClassRepository
                .findByStaffId(staffId)
                .stream()
                .map(TeacherClass::getClassId)
                .filter(Objects::nonNull)
                .distinct()
                .collect(Collectors.toList());

        if (classIds.isEmpty()) {
            return Collections.emptyList();
        }

        List<String> classNames = classRepository
                .findByIdInAndActive(classIds, 1)
                .stream()
                .map(SchoolClass::getClassName)
                .filter(name -> name != null && !name.isBlank())
                .distinct()
                .collect(Collectors.toList());

        if (classNames.isEmpty()) {
            return Collections.emptyList();
        }

        return studentRepository.findByClassNameIn(classNames);
    }

    private void validateStudentName(Student student) {

        if (student == null) {
            throw new IllegalArgumentException(
                    "Student details are required");
        }

        if (student.getStudentName() == null
                || student.getStudentName().isBlank()) {
            throw new IllegalArgumentException(
                    "Student name is required");
        }

        student.setStudentName(student.getStudentName().trim());
    }
}
