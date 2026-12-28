
package com.schoolcrm.controller;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.dto.StudentResponse;
import com.schoolcrm.service.StudentService;
import com.schoolcrm.service.ReportEventPublisher;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/students")
@CrossOrigin(origins = "${app.cors.allowed-origins:http://localhost:5173}")
public class StudentController {

    private final StudentService studentService;
    private final ReportEventPublisher events;

    public StudentController(StudentService studentService, ReportEventPublisher events) {
        this.studentService = studentService;
        this.events = events;
    }

    @GetMapping
    public ResponseEntity<List<StudentResponse>> getAllStudents() {
        return ResponseEntity.ok(studentService.getAllStudents());
    }

    @GetMapping("/{id}")
    public ResponseEntity<StudentResponse> getStudentById(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(studentService.getStudentById(id));
    }

    @GetMapping("/search")
    public ResponseEntity<List<StudentResponse>> searchStudents(
            @RequestParam String keyword
    ) {
        return ResponseEntity.ok(
                studentService.searchStudents(keyword)
        );
    }

    @PostMapping
    public ResponseEntity<StudentResponse> createStudent(
            @Valid @RequestBody StudentRequest request
    ) {
        StudentResponse created = studentService.createStudent(request);
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<StudentResponse> updateStudent(
            @PathVariable Long id,
            @Valid @RequestBody StudentRequest request
    ) {
        StudentResponse updated = studentService.updateStudent(id, request);
        events.publish();
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudent(
            @PathVariable Long id
    ) {
        studentService.deleteStudent(id);
        events.publish();
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/archive")
    public ResponseEntity<StudentResponse> archiveStudent(@PathVariable Long id) {
        StudentResponse archived = studentService.archiveStudent(id);
        events.publish();
        return ResponseEntity.ok(archived);
    }
}
