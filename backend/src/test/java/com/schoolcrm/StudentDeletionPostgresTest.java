
package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.stream.Stream;

import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.dto.StudentResponse;
import com.schoolcrm.entity.Attendance;
import com.schoolcrm.exception.StudentInUseException;
import com.schoolcrm.repository.AttendanceRepository;
import com.schoolcrm.repository.ParentRepository;
import com.schoolcrm.repository.StudentRepository;
import com.schoolcrm.service.AttendanceService;
import com.schoolcrm.service.StudentService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@EnabledIfEnvironmentVariable(
    named = "PARENT_TEST_DATABASE_URL",
    matches = ".+"
)
@SpringBootTest(properties = {
    "spring.jpa.hibernate.ddl-auto=update",
    "app.jwt.secret=VGhpc0lzRGV2ZWxvcG1lbnRPbmx5U2VjcmV0S2V5MzJC",
    "app.admin.username=test-admin@localhost",
    "app.admin.password=TestAdmin!Password2026",
    "spring.mail.username=",
    "spring.mail.password="
})
@Transactional
@Sql(scripts = "classpath:db/manual/20261203_student_documents.sql")
class StudentDeletionPostgresTest {

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add(
            "spring.datasource.url",
            () -> System.getenv("PARENT_TEST_DATABASE_URL")
        );
        registry.add(
            "spring.datasource.username",
            () -> System.getenv("PARENT_TEST_DATABASE_USERNAME")
        );
        registry.add(
            "spring.datasource.password",
            () -> System.getenv("PARENT_TEST_DATABASE_PASSWORD")
        );
    }

    @Autowired private StudentService service;
    @Autowired private StudentRepository students;
    @Autowired private ParentRepository parents;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private AttendanceService attendanceService;
    @Autowired private AttendanceRepository attendance;
    @Autowired private PlatformTransactionManager transactions;

    private StudentResponse createStudent(List<String> documents) {
        StudentRequest request = new StudentRequest();
        request.setStudentName("Deletion test");
        request.setStatus("Active");
        request.setDocuments(documents);
        request.setParentDetails(
            new StudentRequest.ParentDetails(
                "Test parent", "", "", "", ""
            )
        );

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
        StudentResponse student =
            createStudent(List.of("Birth certificate"));

        assertThrows(
            StudentInUseException.class,
            () -> service.deleteStudent(student.getId())
        );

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
        request.setParentDetails(
            new StudentRequest.ParentDetails(
                "Test parent", "", "", "", ""
            )
        );

        StudentResponse student =
            service.createStudent(request);

        students.flush();

        jdbc.update(
            "INSERT INTO crm_attendance " +
            "(id, attendance_date, student_id, status) " +
            "VALUES (900001, CURRENT_DATE, ?, 'PRESENT')",
            student.getId()
        );

        jdbc.update(
            "INSERT INTO crm_student_documents " +
            "(owner_name, student_id, kind, file_name, file_path, " +
            "content_type, file_size, uploaded_at) " +
            "VALUES ('test', ?, 'birth', 'birth.pdf', 'test-key', " +
            "'application/pdf', 10, CURRENT_TIMESTAMP)",
            student.getId()
        );

        assertTrue(
            service.archiveStudent(student.getId())
                .getStatus().equals("Left")
        );

        students.flush();

        var reloaded =
            students.findById(student.getId()).orElseThrow();

        assertTrue(reloaded.getStatus().equals("Left"));
        assertTrue(reloaded.getNotes().equals("Keep notes"));
        assertTrue(
            reloaded.getEmergencyContactName()
                .equals("Emergency person")
        );
        assertTrue(
            reloaded.getDocumentsJson()
                .contains("Legacy certificate")
        );

        assertTrue(parents.existsById(student.getParentId()));

        assertTrue(
            jdbc.queryForObject(
                "SELECT count(*) FROM crm_attendance WHERE student_id = ?",
                Integer.class,
                student.getId()
            ) == 1
        );

        assertTrue(
            jdbc.queryForObject(
                "SELECT count(*) FROM crm_student_documents WHERE student_id = ?",
                Integer.class,
                student.getId()
            ) == 1
        );
    }

    static Stream<String> linkedRecords() {
        return Stream.of(
            "INSERT INTO crm_attendance (id, attendance_date, student_id, status) VALUES (900001, CURRENT_DATE, ?, 'PRESENT')",
            "INSERT INTO crm_fee (id, fee_type, total_amount, student_id) VALUES (900001, 'Tuition', 100, ?)",
            "INSERT INTO crm_fee_payments (id, amount, payment_date, payment_method, fee_structure_id, student_id) VALUES (900001, 10, CURRENT_TIMESTAMP, 'Cash', 900001, ?)",
            "INSERT INTO crm_fee_structures (id, academic_year, amount, discount, term_number, student_id) VALUES (900001, '2026', 100, 0, 1, ?)",
            "INSERT INTO crm_student_documents (owner_name, student_id, kind, file_name, file_path, content_type, file_size, uploaded_at) VALUES ('test', ?, 'birth', 'birth.pdf', 'test-key', 'application/pdf', 10, CURRENT_TIMESTAMP)"
        );
    }

    @ParameterizedTest
    @MethodSource("linkedRecords")
    void protectsLinkedRecords(String sql) {
        StudentResponse student = createStudent(List.of());

        jdbc.update(sql, student.getId());

        assertThrows(
            StudentInUseException.class,
            () -> service.deleteStudent(student.getId())
        );

        assertTrue(students.existsById(student.getId()));
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void waitsForConcurrentAttendanceAndThenRejectsDeletion()
            throws Exception {

        StudentResponse student = createStudent(List.of());

        var executor = Executors.newFixedThreadPool(2);
        var written = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        var deleting = new CountDownLatch(1);

        try {
            var writer = executor.submit(() ->
                new TransactionTemplate(transactions)
                    .executeWithoutResult(status -> {

                        Attendance record = new Attendance();
                        record.setStudentId(student.getId());
                        record.setAttendanceDate(
                            java.time.LocalDate.now()
                        );
                        record.setStatus("PRESENT");

                        attendanceService.save(record);
                        attendance.flush();

                        written.countDown();

                        try {
                            if (!release.await(10, TimeUnit.SECONDS)) {
                                throw new IllegalStateException(
                                    "Writer timed out"
                                );
                            }
                        } catch (InterruptedException ex) {
                            Thread.currentThread().interrupt();
                            throw new IllegalStateException(ex);
                        }
                    })
            );

            assertTrue(written.await(10, TimeUnit.SECONDS));

            var deletion = executor.submit(() -> {
                deleting.countDown();
                service.deleteStudent(student.getId());
            });

            assertTrue(deleting.await(10, TimeUnit.SECONDS));

            assertThrows(
                TimeoutException.class,
                () -> deletion.get(300, TimeUnit.MILLISECONDS)
            );

            release.countDown();
            writer.get(10, TimeUnit.SECONDS);

            var failure = assertThrows(
                java.util.concurrent.ExecutionException.class,
                () -> deletion.get(10, TimeUnit.SECONDS)
            );

            assertTrue(
                failure.getCause() instanceof StudentInUseException
            );

            assertTrue(students.existsById(student.getId()));

        } finally {
            release.countDown();
            executor.shutdown();

            assertTrue(
                executor.awaitTermination(15, TimeUnit.SECONDS)
            );

            jdbc.update(
                "DELETE FROM crm_attendance WHERE student_id = ?",
                student.getId()
            );

            if (students.existsById(student.getId())) {
                service.deleteStudent(student.getId());
            }

            parents.deleteById(student.getParentId());
        }
    }
}
