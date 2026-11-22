
package com.schoolcrm.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.dto.StudentResponse;
import com.schoolcrm.entity.Parent;
import com.schoolcrm.entity.Student;
import com.schoolcrm.repository.ParentRepository;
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
    private final ParentRepository parentRepository;
    private final ObjectMapper objectMapper;

    public StudentService(
            StudentRepository studentRepository,
            ParentRepository parentRepository,
            ObjectMapper objectMapper
    ) {
        this.studentRepository = studentRepository;
        this.parentRepository = parentRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<StudentResponse> getAllStudents() {
        return studentRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentResponse getStudentById(Long id) {
        return toResponse(findStudent(id));
    }

    public StudentResponse createStudent(StudentRequest request) {
        validateRequest(request);

        Student student = new Student();
        updateStudentFields(student, request);

        return toResponse(studentRepository.save(student));
    }

    public StudentResponse updateStudent(Long id, StudentRequest request) {
        validateRequest(request);

        Student student = findStudent(id);
        updateStudentFields(student, request);

        return toResponse(studentRepository.save(student));
    }

    public void deleteStudent(Long id) {
        studentRepository.delete(findStudent(id));
    }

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

    private Student findStudent(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student not found: " + id
                ));
    }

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

        if (!parentRepository.existsById(request.getParentId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected parent or guardian does not exist"
            );
        }
    }

    private void updateStudentFields(
            Student student,
            StudentRequest request
    ) {
        Parent parent = parentRepository.findById(request.getParentId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Selected parent or guardian does not exist"
                ));

        student.setStudentName(request.getStudentName().trim());
        student.setClassName(request.getClassName());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setJoiningDate(request.getJoiningDate());
        student.setStatus(request.getStatus());

        student.setParentId(parent.getId());
        student.setParentName(parent.getName());
        student.setPhone(parent.getPhone());
        student.setWhatsapp(parent.getWhatsappNumber());

        student.setEmergencyContact(request.getEmergencyContact());
        student.setEmergencyContactName(
                request.getEmergencyContactName()
        );

        student.setIsDaycare(request.isDaycare());

        student.setActivitiesJson(
                toJson(request.getActivities())
        );

        student.setDocumentsJson(
                toJson(request.getDocuments())
        );
    }

    private StudentResponse toResponse(Student student) {
        StudentResponse response = new StudentResponse();

        response.setId(student.getId());
        response.setStudentName(student.getStudentName());
        response.setClassName(student.getClassName());
        response.setDateOfBirth(student.getDateOfBirth());
        response.setJoiningDate(student.getJoiningDate());
        response.setStatus(student.getStatus());
        response.setParentId(student.getParentId());

        parentRepository.findById(student.getParentId())
                .ifPresent(parent -> {
                    response.setParentName(parent.getName());
                    response.setPhone(parent.getPhone());
                    response.setWhatsappNumber(
                            parent.getWhatsappNumber()
                    );
                });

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
