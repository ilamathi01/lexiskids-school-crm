
package com.schoolcrm.service;

import com.schoolcrm.entity.Parent;
import com.schoolcrm.entity.Student;
import com.schoolcrm.repository.ParentRepository;
import com.schoolcrm.repository.StudentRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
public class StudentService {

    private final StudentRepository studentRepository;
    private final ParentRepository parentRepository;

    public StudentService(
            StudentRepository studentRepository,
            ParentRepository parentRepository) {
        this.studentRepository = studentRepository;
        this.parentRepository = parentRepository;
    }

    // CREATE: Add a new student
    @Transactional
    public Student addStudent(Student student, Parent parent) {

        validateStudent(student);
        validateParent(parent);

        student.setStatus("ACTIVE");
        student.setJoiningDate(LocalDate.now());

        Parent savedParent = parentRepository.save(parent);
        student.setParentId(savedParent.getId());

        return studentRepository.save(student);
    }

    // READ: Get all students
    @Transactional(readOnly = true)
    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    // READ: Get student by ID
    @Transactional(readOnly = true)
    public Student getStudentById(Long id) {
        validateId(id);

        return studentRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Student not found: " + id));
    }

    // UPDATE: Update existing student
    @Transactional
    public Student updateStudent(
            Long id,
            Student updatedStudent,
            Parent updatedParent) {

        validateId(id);
        validateStudent(updatedStudent);
        validateParent(updatedParent);

        Student existingStudent = getStudentById(id);

        existingStudent.setStudentName(
                updatedStudent.getStudentName().trim());

        existingStudent.setClassName(
                updatedStudent.getClassName());

        existingStudent.setDateOfBirth(
                updatedStudent.getDateOfBirth());

        // Update the existing parent record when it exists
        Long parentId = existingStudent.getParentId();

        if (parentId != null) {
            Parent existingParent = parentRepository.findById(parentId)
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Parent not found: " + parentId));

            existingParent.setName(updatedParent.getName().trim());
            existingParent.setPhone(updatedParent.getPhone());

            parentRepository.save(existingParent);
        } else {
            Parent savedParent = parentRepository.save(updatedParent);
            existingStudent.setParentId(savedParent.getId());
        }

        return studentRepository.save(existingStudent);
    }

    // DELETE: Delete student by ID
    @Transactional
    public void deleteStudent(Long id) {
        validateId(id);

        Student student = getStudentById(id);

        studentRepository.delete(student);
    }

    // READ: Get students by parent ID
    @Transactional(readOnly = true)
    public List<Student> getStudentsByParentId(Long parentId) {
        validateId(parentId);

        if (!parentRepository.existsById(parentId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Parent not found: " + parentId);
        }

        return studentRepository.findByParentId(parentId);
    }

    // SEARCH: Search students by name
    @Transactional(readOnly = true)
    public List<Student> searchStudentsByName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException(
                    "Student name search value is required");
        }

        return studentRepository
                .findByStudentNameContainingIgnoreCase(name.trim());
    }

    // READ: Get students by class
    @Transactional(readOnly = true)
    public List<Student> getStudentsByClass(String className) {
        if (className == null || className.isBlank()) {
            throw new IllegalArgumentException(
                    "Class name is required");
        }

        return studentRepository.findByClassNameIgnoreCase(
                className.trim());
    }

    // READ: Get students by status
    @Transactional(readOnly = true)
    public List<Student> getStudentsByStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException(
                    "Student status is required");
        }

        return studentRepository.findByStatusIgnoreCase(
                status.trim());
    }

    // Validate student fields
    private void validateStudent(Student student) {
        if (student == null) {
            throw new IllegalArgumentException(
                    "Student details are required");
        }

        if (student.getStudentName() == null
                || student.getStudentName().isBlank()) {
            throw new IllegalArgumentException(
                    "Student name is required");
        }

        if (student.getClassName() == null
                || student.getClassName().isBlank()) {
            throw new IllegalArgumentException(
                    "Class name is required");
        }
    }

    // Validate parent fields
    private void validateParent(Parent parent) {
        if (parent == null) {
            throw new IllegalArgumentException(
                    "Parent details are required");
        }

        if (parent.getName() == null
                || parent.getName().isBlank()) {
            throw new IllegalArgumentException(
                    "Parent name is required");
        }

        if (parent.getPhone() == null
                || parent.getPhone().isBlank()) {
            throw new IllegalArgumentException(
                    "Parent phone is required");
        }
    }

    // Validate ID
    private void validateId(Long id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    "ID must be a positive number");
        }
    }
}
