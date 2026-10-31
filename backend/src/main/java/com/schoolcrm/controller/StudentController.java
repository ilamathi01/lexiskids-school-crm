
package com.schoolcrm.controller;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.entity.Parent;
import com.schoolcrm.entity.Student;
import com.schoolcrm.service.StudentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/students")
@CrossOrigin(origins = {
    "http://localhost:8081",
    "http://localhost:5173"
})
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    // CREATE
    @PostMapping
    public ResponseEntity<Student> addStudent(
            @Valid @RequestBody StudentRequest request) {

        Student student = new Student();
        student.setStudentName(request.getStudentName());
        student.setClassName(request.getClassName());
        student.setDateOfBirth(request.getDateOfBirth());

        Parent parent = new Parent();
        parent.setName(request.getParentName());
        parent.setPhone(request.getPhone());

        Student savedStudent =
                studentService.addStudent(student, parent);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedStudent);
    }

    // READ ALL
    @GetMapping
    public ResponseEntity<List<Student>> getAllStudents() {
        return ResponseEntity.ok(
                studentService.getAllStudents());
    }

    // READ BY ID
    @GetMapping("/{id}")
    public ResponseEntity<Student> getStudentById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                studentService.getStudentById(id));
    }

    // UPDATE
    @PutMapping("/{id}")
    public ResponseEntity<Student> updateStudent(
            @PathVariable Long id,
            @Valid @RequestBody StudentRequest request) {

        Student student = new Student();
        student.setStudentName(request.getStudentName());
        student.setClassName(request.getClassName());
        student.setDateOfBirth(request.getDateOfBirth());

        Parent parent = new Parent();
        parent.setName(request.getParentName());
        parent.setPhone(request.getPhone());

        Student updatedStudent =
                studentService.updateStudent(id, student, parent);

        return ResponseEntity.ok(updatedStudent);
    }

    // DELETE
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudent(
            @PathVariable Long id) {

        studentService.deleteStudent(id);

        return ResponseEntity.noContent().build();
    }

    // SEARCH BY NAME
    @GetMapping("/search")
    public ResponseEntity<List<Student>> searchStudents(
            @RequestParam String name) {

        return ResponseEntity.ok(
                studentService.searchStudentsByName(name.trim()));
    }

    // READ BY PARENT ID
    @GetMapping("/parent/{parentId}")
    public ResponseEntity<List<Student>> getStudentsByParentId(
            @PathVariable Long parentId) {

        return ResponseEntity.ok(
                studentService.getStudentsByParentId(parentId));
    }

    // READ BY CLASS
    @GetMapping("/class/{className}")
    public ResponseEntity<List<Student>> getStudentsByClass(
            @PathVariable String className) {

        return ResponseEntity.ok(
                studentService.getStudentsByClass(className));
    }

    // READ BY STATUS
    @GetMapping("/status/{status}")
    public ResponseEntity<List<Student>> getStudentsByStatus(
            @PathVariable String status) {

        return ResponseEntity.ok(
                studentService.getStudentsByStatus(status));
    }
}
