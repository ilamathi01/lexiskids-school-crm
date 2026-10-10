
package com.schoolcrm.controller;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.entity.Parent;
import com.schoolcrm.entity.Student;
import com.schoolcrm.service.StudentService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    // POST: Create a student
    @PostMapping
    public ResponseEntity<Student> addStudent(
            @RequestBody StudentRequest request) {

        Student student = new Student();
        student.setStudentName(request.getStudentName());
        student.setClassName(request.getClassName());
        student.setDateOfBirth(request.getDateOfBirth());

        Parent parent = new Parent();
        parent.setName(request.getParentName());
        parent.setPhone(request.getPhone());

        Student savedStudent =
                studentService.addStudent(student, parent);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedStudent);
    }

    // GET: Retrieve all students
    @GetMapping
    public ResponseEntity<List<Student>> getAllStudents() {

        List<Student> students =
                studentService.getAllStudents();

        return ResponseEntity.ok(students);
    }
}
