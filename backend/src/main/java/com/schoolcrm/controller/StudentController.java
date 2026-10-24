
package com.schoolcrm.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.entity.AuthUser;
import com.schoolcrm.entity.Student;
import com.schoolcrm.repository.AuthUserRepository;
import com.schoolcrm.service.StudentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/students")
@CrossOrigin(origins = "${app.cors.allowed-origins}")
public class StudentController {

    private final StudentService studentService;
    private final AuthUserRepository authUserRepository;

    public StudentController(
            StudentService studentService,
            AuthUserRepository authUserRepository) {
        this.studentService = studentService;
        this.authUserRepository = authUserRepository;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<Student> createStudent(
            @Valid @RequestBody StudentRequest request) {

        Student student = new Student();

        student.setStudentName(request.getStudentName());
        student.setClassName(request.getClassName());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setJoiningDate(request.getJoiningDate());

        student.setStatus(
                request.getStatus() != null
                        ? request.getStatus()
                        : "Active");

        student.setParentName(request.getParentName());
        student.setPhone(request.getPhone());

        student.setWhatsapp(
                request.getWhatsapp() != null
                        ? request.getWhatsapp()
                        : request.getPhone());

        student.setEmergencyContact(
                request.getEmergencyContact());

        student.setDaycare(request.getDaycare());

        if (request.getDocuments() != null) {
            student.setDocuments(request.getDocuments());
        }

        if (request.getActivities() != null) {
            student.setActivities(request.getActivities());
        }

        Student savedStudent = studentService.addStudent(student);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedStudent);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<List<Student>> getStudents(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String className,
            @RequestParam(required = false) String status) {

        List<Student> students;

        if (search != null && !search.isBlank()) {
            students =
                    studentService.searchStudentsByName(search);
        } else if (className != null && !className.isBlank()) {
            students =
                    studentService.getStudentsByClass(className);
        } else if (status != null && !status.isBlank()) {
            students =
                    studentService.getStudentsByStatus(status);
        } else {
            students = studentService.getAllStudents();
        }

        return ResponseEntity.ok(students);
    }

    @GetMapping("/teacher/assigned")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<List<Student>> getAssignedStudents(
            @AuthenticationPrincipal Jwt jwt) {

        if (jwt == null || jwt.getSubject() == null) {
            throw new AccessDeniedException(
                    "Authenticated user not found");
        }

        AuthUser user = authUserRepository
                .findByUsername(jwt.getSubject())
                .filter(AuthUser::isActive)
                .orElseThrow(() -> new AccessDeniedException(
                        "Active user account not found"));

        if (user.getStaffId() == null) {
            throw new AccessDeniedException(
                    "Teacher is not linked to a staff record");
        }

        return ResponseEntity.ok(
                studentService.getStudentsForTeacher(
                        user.getStaffId()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<Student> getStudentById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                studentService.getStudentById(id));
    }

    @GetMapping("/parent/{parentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<List<Student>> getStudentsByParentId(
            @PathVariable Long parentId) {

        return ResponseEntity.ok(
                studentService.getStudentsByParentId(parentId));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<Student> updateStudent(
            @PathVariable Long id,
            @Valid @RequestBody StudentRequest request) {

        Student updatedStudent =
                studentService.updateStudent(id, request);

        return ResponseEntity.ok(updatedStudent);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<Void> deleteStudent(
            @PathVariable Long id) {

        studentService.deleteStudent(id);

        return ResponseEntity.noContent().build();
    }
}
