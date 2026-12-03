package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.dto.StudentResponse;
import com.schoolcrm.student.repository.ParentRepository;
import com.schoolcrm.service.StudentService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;

@EnabledIfEnvironmentVariable(named = "PARENT_TEST_DATABASE_URL", matches = ".+")
@SpringBootTest(properties = {
        "spring.jpa.hibernate.ddl-auto=update",
        "app.jwt.secret=VGhpc0lzRGV2ZWxvcG1lbnRPbmx5U2VjcmV0S2V5MzJC",
        "app.admin.username=test-admin@localhost",
        "app.admin.password=TestAdmin!Password2026",
        "spring.mail.username=",
        "spring.mail.password="
})
@Sql(scripts = "classpath:db/manual/20261203_student_documents.sql")
class StudentParentTransactionTest {
    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("PARENT_TEST_DATABASE_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("PARENT_TEST_DATABASE_USERNAME"));
        registry.add("spring.datasource.password", () -> System.getenv("PARENT_TEST_DATABASE_PASSWORD"));
    }

    @Autowired private StudentService service;
    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.schoolcrm.client.LinkedRecordsClient linkedRecords;
    @Autowired private ParentRepository parents;

    @Test
    void parentCreationRollsBackWhenStudentInsertFails() {
        long before = parents.count();
        StudentRequest request = new StudentRequest();
        request.setStudentName("Test student");
        request.setClassName("x".repeat(300));
        request.setStatus("Active");
        request.setParentDetails(new StudentRequest.ParentDetails("Test parent", "", "", "", ""));

        assertThrows(RuntimeException.class, () -> service.createStudent(request));
        assertEquals(before, parents.count());
    }

    @Test
    void createsAndReloadsStudentWithParentDetails() {
        StudentRequest request = new StudentRequest();
        request.setStudentName("Test student");
        request.setStatus("Active");
        request.setParentDetails(new StudentRequest.ParentDetails(
                " Test parent ", "9876543210", "", "a@example.com", "Main Street"));
        request.setGender(" Girl ");
        request.setAdmissionNumber(" ADM-123 ");
        request.setGuardianRelationship(" Mother ");
        request.setNotes(" Initial notes ");
        StudentResponse saved = service.createStudent(request);
        try {
            StudentResponse reloaded = service.getStudentById(saved.getId());
            assertEquals(saved.getParentId(), reloaded.getParentId());
            assertEquals("Test parent", reloaded.getParentName());
            assertEquals("9876543210", reloaded.getPhone());
            assertEquals("a@example.com", reloaded.getParentEmail());
            assertEquals("Main Street", reloaded.getParentAddress());
            assertEquals("Girl", reloaded.getGender());
            assertEquals("ADM-123", reloaded.getAdmissionNumber());
            assertEquals("Mother", reloaded.getGuardianRelationship());
            assertEquals("Initial notes", reloaded.getNotes());

            StudentRequest update = new StudentRequest();
            update.setStudentName("Test student");
            update.setStatus("Active");
            update.setParentId(saved.getParentId());
            update.setGender("Updated");
            update.setNotes("");
            service.updateStudent(saved.getId(), update);
            StudentResponse updated = service.getStudentById(saved.getId());
            assertEquals("Updated", updated.getGender());
            assertEquals("", updated.getNotes());
            assertEquals("ADM-123", updated.getAdmissionNumber());
            assertEquals("Mother", updated.getGuardianRelationship());
        } finally {
            service.deleteStudent(saved.getId());
            parents.deleteById(saved.getParentId());
        }
    }
}
