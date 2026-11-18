
package com.schoolcrm.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.dto.StudentResponse;
import com.schoolcrm.entity.Student;
import com.schoolcrm.repository.StudentRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collections;
import java.util.List;

@Service
@Transactional
public class StudentService {

    private final StudentRepository studentRepository;
    private final ObjectMapper objectMapper;

    public StudentService(
            StudentRepository studentRepository,
            ObjectMapper objectMapper
    ) {
        this.studentRepository = studentRepository;
        this.objectMapper = objectMapper;
    }

    // Get all students
    @Transactional(readOnly = true)
    public List<StudentResponse> getAllStudents() {
        return studentRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get student by ID
    @Transactional(readOnly = true)
    public StudentResponse getStudentById(Long id) {
        return toResponse(findStudent(id));
    }

    // Create student
    public StudentResponse createStudent(StudentRequest request) {
        validateRequest(request);

        Student student = new Student();

        updateStudentFields(student, request);

        Student savedStudent = studentRepository.save(student);

        return toResponse(savedStudent);
    }

    // Update student
    public StudentResponse updateStudent(
            Long id,
            StudentRequest request
    ) {
        validateRequest(request);

        Student student = findStudent(id);

        updateStudentFields(student, request);

        Student updatedStudent = studentRepository.save(student);

        return toResponse(updatedStudent);
    }

    // Delete student
    public void deleteStudent(Long id) {
        Student student = findStudent(id);
        studentRepository.delete(student);
    }

    // Search students
    @Transactional(readOnly = true)
    public List<StudentResponse> searchStudents(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAllStudents();
        }

        return studentRepository.searchStudents(keyword.trim())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Find student or return 404
    private Student findStudent(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student not found: " + id
                ));
    }

    // Basic request validation
    private void validateRequest(StudentRequest request) {

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Student request cannot be empty"
            );
        }

        if (request.getStudentName() == null
                || request.getStudentName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Student name is required"
            );
        }

        if (request.getParentId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Parent ID is required"
            );
        }
    }

    // Update entity fields
    private void updateStudentFields(
            Student student,
            StudentRequest request
    ) {

        student.setStudentName(
                request.getStudentName().trim()
        );

        student.setClassName(
                request.getClassName()
        );

        student.setDateOfBirth(
                request.getDateOfBirth()
        );

        student.setJoiningDate(
                request.getJoiningDate()
        );

        student.setStatus(
                request.getStatus()
        );

        student.setParentId(
                request.getParentId()
        );

        student.setEmergencyContact(
                request.getEmergencyContact()
        );

        student.setEmergencyContactName(
                request.getEmergencyContactName()
        );

        // Boolean maps to database column: is_daycare
        student.setIsDaycare(
                request.isDaycare()
        );

        // Activities
        student.setActivitiesJson(
                toJson(request.getActivities())
        );

        // Documents
        student.setDocumentsJson(
                toJson(request.getDocuments())
        );
    }

    // Convert Student entity to API response
    private StudentResponse toResponse(Student student) {

        StudentResponse response = new StudentResponse();

        response.setId(
                student.getId()
        );

        response.setStudentName(
                student.getStudentName()
        );

        response.setClassName(
                student.getClassName()
        );

        response.setDateOfBirth(
                student.getDateOfBirth()
        );

        response.setJoiningDate(
                student.getJoiningDate()
        );

        response.setStatus(
                student.getStatus()
        );

        response.setParentId(
                student.getParentId()
        );

        response.setParentName(
                student.getParentName()
        );

        response.setPhone(
                student.getPhone()
        );

        response.setWhatsappNumber(
                student.getWhatsapp()
        );

        response.setEmergencyContact(
                student.getEmergencyContact()
        );

        response.setEmergencyContactName(
                student.getEmergencyContactName()
        );

        response.setActivities(
                fromJson(student.getActivitiesJson())
        );

        response.setDocuments(
                fromJson(student.getDocumentsJson())
        );

        response.setDaycare(
                Boolean.TRUE.equals(student.getIsDaycare())
        );

        return response;
    }

    // Convert List<String> to JSON
    private String toJson(List<String> values) {

        try {
            return objectMapper.writeValueAsString(
                    values == null
                            ? Collections.emptyList()
                            : values
            );

        } catch (JsonProcessingException exception) {
            throw new IllegalStateException(
                    "Unable to serialize student data",
                    exception
            );
        }
    }

    // Convert JSON to List<String>
    private List<String> fromJson(String json) {

        try {
            if (json == null || json.isBlank()) {
                return Collections.emptyList();
            }

            List<String> values = objectMapper.readValue(
                    json,
                    new TypeReference<List<String>>() {}
            );

            return values == null
                    ? Collections.emptyList()
                    : values;

        } catch (JsonProcessingException exception) {
            throw new IllegalStateException(
                    "Unable to read student data",
                    exception
            );
        }
    }
}
