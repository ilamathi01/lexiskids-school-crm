package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import java.util.List;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.dto.StudentResponse;
import com.schoolcrm.client.LinkedRecordsClient;
import com.schoolcrm.exception.DownstreamUnavailableException;
import com.schoolcrm.exception.StudentInUseException;
import com.schoolcrm.student.repository.ParentRepository;
import com.schoolcrm.student.repository.StudentRepository;
import com.schoolcrm.service.StudentService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@EnabledIfEnvironmentVariable(named = "PARENT_TEST_DATABASE_URL", matches = ".+")
@SpringBootTest(properties = {
        "spring.jpa.hibernate.ddl-auto=validate",
        "app.jwt.secret=VGhpc0lzRGV2ZWxvcG1lbnRPbmx5U2VjcmV0S2V5MzJC",
        "app.admin.username=test-admin@localhost",
        "app.admin.password=TestAdmin!Password2026",
        "spring.mail.username=",
        "spring.mail.password="
})
@Transactional
class StudentDeletionPostgresTest {
    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("PARENT_TEST_DATABASE_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("PARENT_TEST_DATABASE_USERNAME"));
        registry.add("spring.datasource.password", () -> System.getenv("PARENT_TEST_DATABASE_PASSWORD"));
    }

    @Autowired private StudentService service;
    @Autowired private StudentRepository students;
    @Autowired private ParentRepository parents;
    @Autowired private JdbcTemplate jdbc;
    @MockitoBean private LinkedRecordsClient linkedRecords;

    private StudentResponse createStudent(List<String> documents) {
        StudentRequest request = new StudentRequest();
        request.setStudentName("Deletion test");
        request.setStatus("Active");
        request.setDocuments(documents);
        request.setParentDetails(new StudentRequest.ParentDetails("Test parent", "", "", "", ""));
        StudentResponse saved = service.createStudent(request);
        students.flush();
        return saved;
    }

    @Test
    void deletesUnlinkedStudentButKeepsParent() {
        StudentResponse student = createStudent(List.of());
        service.deleteStudent(student.getId());
        students.flush();
        assertFalse(students.existsById(student.getId()));
        assertTrue(parents.existsById(student.getParentId()));
    }

    @Test
    void protectsLegacyDocuments() {
        StudentResponse student = createStudent(List.of("Birth certificate"));
        assertThrows(StudentInUseException.class, () -> service.deleteStudent(student.getId()));
        assertTrue(students.existsById(student.getId()));
    }

    @Test
    void archiveChangesOnlyStatusAndKeepsLinkedRecords() {
        StudentRequest request = new StudentRequest();
        request.setStudentName("Archive test");
        request.setStatus("Active");
        request.setNotes("Keep notes");
        request.setEmergencyContactName("Emergency person");
        request.setDocuments(List.of("Legacy certificate"));
        request.setParentDetails(new StudentRequest.ParentDetails("Test parent", "", "", "", ""));
        StudentResponse student = service.createStudent(request);
        students.flush();
        jdbc.update("INSERT INTO crm_student_documents (owner_name, student_id, kind, file_name, file_path, content_type, file_size, uploaded_at) VALUES ('test', ?, 'birth', 'birth.pdf', 'test-key', 'application/pdf', 10, CURRENT_TIMESTAMP)", student.getId());

        assertTrue(service.archiveStudent(student.getId()).getStatus().equals("Left"));
        students.flush();
        var reloaded = students.findById(student.getId()).orElseThrow();
        assertTrue(reloaded.getStatus().equals("Left"));
        assertTrue(reloaded.getNotes().equals("Keep notes"));
        assertTrue(reloaded.getEmergencyContactName().equals("Emergency person"));
        assertTrue(reloaded.getDocumentsJson().contains("Legacy certificate"));
        assertTrue(parents.existsById(student.getParentId()));
        assertTrue(jdbc.queryForObject("SELECT count(*) FROM crm_student_documents WHERE student_id = ?", Integer.class, student.getId()) == 1);
    }

    @Test
    void protectsStudentWithDocumentRows() {
        StudentResponse student = createStudent(List.of());
        jdbc.update("INSERT INTO crm_student_documents (owner_name, student_id, kind, file_name, file_path, content_type, file_size, uploaded_at) VALUES ('test', ?, 'birth', 'birth.pdf', 'test-key', 'application/pdf', 10, CURRENT_TIMESTAMP)", student.getId());
        assertThrows(StudentInUseException.class, () -> service.deleteStudent(student.getId()));
        assertTrue(students.existsById(student.getId()));
    }

    @Test
    void protectsStudentWithRecordsOwnedByOtherServices() {
        StudentResponse student = createStudent(List.of());
        when(linkedRecords.hasLinkedRecords(student.getId())).thenReturn(true);
        assertThrows(StudentInUseException.class, () -> service.deleteStudent(student.getId()));
        assertTrue(students.existsById(student.getId()));
    }

    @Test
    void refusesToDeleteWhenOtherServicesAreUnavailable() {
        StudentResponse student = createStudent(List.of());
        when(linkedRecords.hasLinkedRecords(student.getId()))
                .thenThrow(new DownstreamUnavailableException("attendance-service", new RuntimeException()));
        assertThrows(DownstreamUnavailableException.class, () -> service.deleteStudent(student.getId()));
        assertTrue(students.existsById(student.getId()));
    }
}