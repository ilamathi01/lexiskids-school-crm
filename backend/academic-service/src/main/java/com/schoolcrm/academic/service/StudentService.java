
package com.schoolcrm.academic.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.schoolcrm.academic.client.FinanceClient;
import com.schoolcrm.academic.dto.StudentRequest;
import com.schoolcrm.academic.dto.StudentResponse;
import com.schoolcrm.academic.entity.Parent;
import com.schoolcrm.academic.entity.Student;
import com.schoolcrm.common.exception.StudentInUseException;
import com.schoolcrm.common.exception.StudentNotFoundException;
import com.schoolcrm.academic.repository.ParentRepository;
import com.schoolcrm.academic.repository.StudentRepository;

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
    private final ParentService parentService;
    private final ObjectMapper objectMapper;
    private final FinanceClient financeClient;

    public StudentService(
            StudentRepository studentRepository,
            ParentRepository parentRepository,
            ParentService parentService,
            ObjectMapper objectMapper,
            FinanceClient financeClient
    ) {
        this.studentRepository = studentRepository;
        this.parentRepository = parentRepository;
        this.parentService = parentService;
        this.objectMapper = objectMapper;
        this.financeClient = financeClient;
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
        validateRequest(request, true);

        Student student = new Student();
        Parent parent = resolveParent(request);
        updateStudentFields(student, request, parent);

        return toResponse(studentRepository.save(student), parent);
    }

    public StudentResponse updateStudent(Long id, StudentRequest request) {
        validateRequest(request, false);

        Student student = findStudent(id);
        Parent parent;
        if (request.getParentDetails() != null) {
            if (student.getParentId() != null) {
                parent = parentRepository.findById(student.getParentId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Student guardian record is missing"
                        ));
                var details = request.getParentDetails();
                parent.setName(details.name().trim());
                parent.setPhone(details.phone());
                parent.setWhatsappNumber(details.whatsappNumber());
                parent.setEmail(details.email());
                parent.setAddress(details.address());
                parent = parentRepository.save(parent);
            } else {
                parent = resolveParent(request);
            }
        } else {
            parent = resolveParent(request);
        }
        updateStudentFields(student, request, parent);

        return toResponse(studentRepository.save(student), parent);
    }

    public void deleteStudent(Long id) {
        Student student = studentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new StudentNotFoundException("Student not found: " + id));
        if (!fromJson(student.getDocumentsJson()).isEmpty()
                || studentRepository.hasLinkedRecords(id)
                || financeClient.hasLinkedStudentRecords(id)) {
            throw new StudentInUseException();
        }
        studentRepository.delete(student);
    }

    public StudentResponse archiveStudent(Long id) {
        Student student = studentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new StudentNotFoundException("Student not found: " + id));
        student.setStatus("Left");
        return toResponse(student);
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

    private void validateRequest(StudentRequest request, boolean creating) {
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

        if ((request.getParentId() == null) == (request.getParentDetails() == null)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provide either a parent ID or parent details"
            );
        }

    }

    private Parent resolveParent(StudentRequest request) {
        if (request.getParentDetails() != null) {
            var details = request.getParentDetails();
            Parent parent = new Parent();
            parent.setName(details.name());
            parent.setPhone(details.phone());
            parent.setWhatsappNumber(details.whatsappNumber());
            parent.setEmail(details.email());
            parent.setAddress(details.address());
            return parentService.createParent(parent);
        }
        return parentRepository.findById(request.getParentId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Selected parent or guardian does not exist"
                ));
    }

    private void updateStudentFields(Student student, StudentRequest request, Parent parent) {
        student.setStudentName(request.getStudentName().trim());
        student.setClassName(request.getClassName());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setJoiningDate(request.getJoiningDate());
        student.setStatus(request.getStatus());
        if (request.getGender() != null) student.setGender(request.getGender().trim());
        if (request.getAdmissionNumber() != null) student.setAdmissionNumber(request.getAdmissionNumber().trim());
        if (request.getGuardianRelationship() != null) student.setGuardianRelationship(request.getGuardianRelationship().trim());
        if (request.getNotes() != null) student.setNotes(request.getNotes().trim());

        student.setParentId(parent.getId());
        student.setParentName(parent.getName());
        student.setPhone(parent.getPhone());
        student.setWhatsapp(parent.getWhatsappNumber());

        student.setEmergencyContact(request.getEmergencyContact());
        student.setEmergencyContactName(
                request.getEmergencyContactName()
        );

        student.setIsDaycare(request.isDaycare());
        student.setDaycare((short) (request.isDaycare() ? 1 : 0));

        student.setActivitiesJson(
                toJson(request.getActivities())
        );

        student.setDocumentsJson(
                toJson(request.getDocuments())
        );
    }

    private StudentResponse toResponse(Student student) {
        Parent parent = student.getParentId() == null
                ? null
                : parentRepository.findById(student.getParentId()).orElse(null);
        return toResponse(student, parent);
    }

    private StudentResponse toResponse(Student student, Parent parent) {
        StudentResponse response = new StudentResponse();

        response.setId(student.getId());
        response.setStudentName(student.getStudentName());
        response.setClassName(student.getClassName());
        response.setDateOfBirth(student.getDateOfBirth());
        response.setJoiningDate(student.getJoiningDate());
        response.setGender(student.getGender());
        response.setAdmissionNumber(student.getAdmissionNumber());
        response.setGuardianRelationship(student.getGuardianRelationship());
        response.setNotes(student.getNotes());
        response.setStatus(student.getStatus());
        response.setParentId(student.getParentId());

        if (parent != null) {
            response.setParentName(parent.getName());
            response.setPhone(parent.getPhone());
            response.setWhatsappNumber(parent.getWhatsappNumber());
            response.setParentEmail(parent.getEmail());
            response.setParentAddress(parent.getAddress());
        }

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
