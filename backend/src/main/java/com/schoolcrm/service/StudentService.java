
package com.schoolcrm.service;

import com.schoolcrm.entity.Parent;
import com.schoolcrm.entity.Student;
import com.schoolcrm.repository.ParentRepository;
import com.schoolcrm.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    @Transactional
    public Student addStudent(Student student, Parent parent) {

        if (student.getStudentName() == null
                || student.getStudentName().isBlank()) {
            throw new IllegalArgumentException(
                    "Student name is required");
        }

        if (parent.getName() == null
                || parent.getName().isBlank()) {
            throw new IllegalArgumentException(
                    "Parent name is required");
        }

        student.setStatus("ACTIVE");
        student.setJoiningDate(LocalDate.now());

        Parent savedParent = parentRepository.save(parent);

        student.setParentId(savedParent.getId());

        return studentRepository.save(student);
    }

    @Transactional(readOnly = true)
    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }
}
