
package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.math.BigDecimal;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.schoolcrm.exception.PayslipConflictException;
import com.schoolcrm.repository.StudentRepository;
import com.schoolcrm.service.PayslipService;
import com.schoolcrm.service.PrivateFileService;
import com.schoolcrm.service.S3DocumentStorage;
import com.schoolcrm.service.StudentDocumentService;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionTemplate;

@EnabledIfEnvironmentVariable(
    named = "DOC_TEST_DATABASE_URL",
    matches = ".+"
)
class StudentDocumentPostgresTest {

    private JdbcTemplate admin;
    private JdbcTemplate jdbc;

    private String schema;

    private StudentDocumentService service;
    private PrivateFileService files;
    private PayslipService payslips;

    private TransactionTemplate transactions;

    @BeforeEach
    void setUp() {

        String url =
            System.getenv("DOC_TEST_DATABASE_URL");

        String user =
            System.getenv("DOC_TEST_DATABASE_USERNAME");

        String password =
            System.getenv("DOC_TEST_DATABASE_PASSWORD");

        DriverManagerDataSource root =
            new DriverManagerDataSource(
                url,
                user,
                password
            );

        admin = new JdbcTemplate(root);

        schema = "doc_test_" +
            UUID.randomUUID().toString().replace("-", "");

        admin.execute("CREATE SCHEMA " + schema);

        String separator =
            url.contains("?") ? "&" : "?";

        DriverManagerDataSource isolated =
            new DriverManagerDataSource(
                url + separator + "currentSchema=" + schema,
                user,
                password
            );

        jdbc = new JdbcTemplate(isolated);

        jdbc.execute(
            "CREATE TABLE crm_students (id BIGINT PRIMARY KEY)"
        );

        jdbc.update(
            "INSERT INTO crm_students (id) VALUES (?)",
            7
        );

        jdbc.execute(
            "CREATE TABLE crm_staff (id BIGINT PRIMARY KEY)"
        );

        jdbc.update(
            "INSERT INTO crm_staff (id) VALUES (?)",
            42
        );

        jdbc.execute(
            "CREATE TABLE crm_expenses (id BIGINT PRIMARY KEY)"
        );

        new ResourceDatabasePopulator(
            new ClassPathResource(
                "db/manual/20261203_student_documents.sql"
            )
        ).execute(isolated);

        new ResourceDatabasePopulator(
            new ClassPathResource(
                "db/manual/20261203_staff_expense_files_payslips.sql"
            )
        ).execute(isolated);

        StudentRepository students =
            mock(StudentRepository.class);

        when(students.existsById(7L))
            .thenReturn(true);

        S3DocumentStorage storage =
            mock(S3DocumentStorage.class);

        when(
            storage.signedUrl(
                org.mockito.ArgumentMatchers.anyString()
            )
        ).thenReturn("signed-url");

        when(
            storage.signedUrl(
                org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyBoolean()
            )
        ).thenReturn("signed-file");

        service = new StudentDocumentService(
            jdbc,
            students,
            storage
        );

        files = new PrivateFileService(
            jdbc,
            storage
        );

        payslips = new PayslipService(
            jdbc,
            new ObjectMapper()
        );

        transactions = new TransactionTemplate(
            new DataSourceTransactionManager(isolated)
        );
    }

    @AfterEach
    void tearDown() {

        if (admin != null && schema != null) {
            admin.execute(
                "DROP SCHEMA " + schema + " CASCADE"
            );
        }
    }

    @Test
    void studentProfileMigrationIsRepeatableAndPreservesExistingRows()
            throws Exception {

        String migration = new String(
            new ClassPathResource(
                "db/manual/20261203_student_profile_fields.sql"
            ).getContentAsByteArray(),
            StandardCharsets.UTF_8
        );

        transactions.executeWithoutResult(
            status -> jdbc.execute(migration)
        );

        jdbc.update(
            "UPDATE crm_students SET gender = ?, notes = ? WHERE id = ?",
            "Test",
            "Notes",
            7
        );

        transactions.executeWithoutResult(
            status -> jdbc.execute(migration)
        );

        assertEquals(
            "Test",
            jdbc.queryForObject(
                "SELECT gender FROM crm_students WHERE id = 7",
                String.class
            )
        );

        assertEquals(
            "Notes",
            jdbc.queryForObject(
                "SELECT notes FROM crm_students WHERE id = 7",
                String.class
            )
        );
    }

    @Test
    void persistsReplacementAndIsolatesOwners()
            throws Exception {

        MockMultipartFile first =
            new MockMultipartFile(
                "file",
                "first.pdf",
                "application/pdf",
                "%PDF-first".getBytes(StandardCharsets.UTF_8)
            );

        MockMultipartFile second =
            new MockMultipartFile(
                "file",
                "second.pdf",
                "application/pdf",
                "%PDF-second".getBytes(StandardCharsets.UTF_8)
            );

        service.upload("alice", 7, "birth", first);
        service.upload("alice", 7, "birth", second);

        assertEquals(
            1,
            service.list("alice", 7).size()
        );

        assertEquals(
            "second.pdf",
            service.list("alice", 7).get(0).file_name()
        );

        assertEquals(
            "signed-url",
            service.url("alice", 7, "birth")
        );

        assertEquals(
            0,
            service.list("bob", 7).size()
        );

        assertThrows(
            IllegalArgumentException.class,
            () -> service.url("bob", 7, "birth")
        );
    }

    @Test
    void isolatesStaffAndExpenseFilesAndRejectsSpoofedImages()
            throws Exception {

        MockMultipartFile file =
            new MockMultipartFile(
                "file",
                "bill.pdf",
                "application/pdf",
                "%PDF-test".getBytes(StandardCharsets.UTF_8)
            );

        String id = files.upload(
            "alice",
            "expense",
            false,
            file
        );

        assertEquals(
            "signed-file",
            files.signedUrl("alice", "expense", id)
        );

        assertThrows(
            IllegalArgumentException.class,
            () -> files.signedUrl("bob", "expense", id)
        );

        assertThrows(
            IllegalArgumentException.class,
            () -> files.signedUrl("alice", "staff", id)
        );

        MockMultipartFile spoof =
            new MockMultipartFile(
                "file",
                "photo.jpg",
                "image/jpeg",
                "not-an-image".getBytes(StandardCharsets.UTF_8)
            );

        assertThrows(
            IllegalArgumentException.class,
            () -> files.upload("alice", "staff", true, spoof)
        );

        assertThrows(
            IllegalArgumentException.class,
            () -> files.upload("alice", "expense", false, spoof)
        );
    }

    @Test
    void rejectsStaleConcurrentPayslipsAndPreservesHistory()
            throws Exception {

        PayslipService.SalaryParts parts =
            new PayslipService.SalaryParts(
                money(100),
                money(20),
                money(5),
                money(3),
                money(2),
                money(1),
                money(4)
            );

        PayslipService.Snapshot snapshot =
            new PayslipService.Snapshot(
                "2026-12",
                "2026-12-03",
                "Cash",
                new PayslipService.StaffSnapshot(
                    "42",
                    "E42",
                    "Test",
                    "Teacher",
                    "",
                    ""
                ),
                parts,
                money(125),
                money(10),
                money(115)
            );

        PayslipService.CreateRequest first =
            new PayslipService.CreateRequest(
                snapshot,
                0,
                ""
            );

        var executor =
            Executors.newFixedThreadPool(2);

        try {

            CountDownLatch start =
                new CountDownLatch(1);

            java.util.concurrent.Callable<PayslipService.Payslip> submit =
                () -> {
                    start.await();

                    return transactions.execute(
                        status -> payslips.create(
                            42,
                            "alice",
                            first
                        )
                    );
                };

            Future<PayslipService.Payslip> a =
                executor.submit(submit);

            Future<PayslipService.Payslip> b =
                executor.submit(submit);

            start.countDown();

            int success = 0;
            int conflict = 0;

            for (
                Future<PayslipService.Payslip> result :
                java.util.List.of(a, b)
            ) {

                try {

                    assertEquals(
                        1,
                        result.get().revision()
                    );

                    success++;

                } catch (ExecutionException exception) {

                    assertTrue(
                        exception.getCause()
                            instanceof PayslipConflictException
                    );

                    conflict++;
                }
            }

            assertEquals(1, success);
            assertEquals(1, conflict);

        } finally {
            executor.shutdownNow();
        }

        assertThrows(
            IllegalArgumentException.class,
            () -> transactions.execute(
                status -> payslips.create(
                    42,
                    "alice",
                    new PayslipService.CreateRequest(
                        snapshot,
                        1,
                        ""
                    )
                )
            )
        );

        transactions.execute(
            status -> payslips.create(
                42,
                "alice",
                new PayslipService.CreateRequest(
                    snapshot,
                    1,
                    "Correction"
                )
            )
        );

        assertEquals(
            java.util.List.of(2, 1),
            payslips.list(42)
                .stream()
                .map(PayslipService.Payslip::revision)
                .toList()
        );
    }

    @Test
    void calendarMigrationConvertsLegacyTimesAndCanBeReapplied()
            throws Exception {

        jdbc.execute(
            "CREATE TABLE crm_calendar_event " +
            "(id BIGINT PRIMARY KEY, event_time VARCHAR(255))"
        );

        jdbc.update(
            "INSERT INTO crm_calendar_event (id, event_time) VALUES (?, ?)",
            1,
            "09:30"
        );

        String migration = new String(
            new ClassPathResource(
                "db/manual/20261203_calendar_event_fields.sql"
            ).getContentAsByteArray(),
            StandardCharsets.UTF_8
        );

        transactions.executeWithoutResult(
            status -> jdbc.execute(migration)
        );

        transactions.executeWithoutResult(
            status -> jdbc.execute(migration)
        );

        assertEquals(
            "09:30:00",
            jdbc.queryForObject(
                "SELECT event_time::text " +
                "FROM crm_calendar_event WHERE id = 1",
                String.class
            )
        );

        assertEquals(
            "time without time zone",
            jdbc.queryForObject(
                """
                SELECT data_type
                FROM information_schema.columns
                WHERE table_schema = current_schema()
                  AND table_name = 'crm_calendar_event'
                  AND column_name = 'event_time'
                """,
                String.class
            )
        );
    }

    @Test
    void calendarMigrationRejectsInvalidLegacyTimeWithoutChangingIt()
            throws Exception {

        jdbc.execute(
            "CREATE TABLE crm_calendar_event " +
            "(id BIGINT PRIMARY KEY, event_time VARCHAR(255))"
        );

        jdbc.update(
            "INSERT INTO crm_calendar_event (id, event_time) VALUES (?, ?)",
            1,
            "invalid-time"
        );

        String migration = new String(
            new ClassPathResource(
                "db/manual/20261203_calendar_event_fields.sql"
            ).getContentAsByteArray(),
            StandardCharsets.UTF_8
        );

        assertThrows(
            org.springframework.dao.DataAccessException.class,
            () -> transactions.executeWithoutResult(
                status -> jdbc.execute(migration)
            )
        );

        assertEquals(
            "invalid-time",
            jdbc.queryForObject(
                "SELECT event_time " +
                "FROM crm_calendar_event WHERE id = 1",
                String.class
            )
        );

        assertEquals(
            "character varying",
            jdbc.queryForObject(
                """
                SELECT data_type
                FROM information_schema.columns
                WHERE table_schema = current_schema()
                  AND table_name = 'crm_calendar_event'
                  AND column_name = 'event_time'
                """,
                String.class
            )
        );
    }

    private static BigDecimal money(int value) {
        return BigDecimal.valueOf(value);
    }
}
