
package com.schoolcrm;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.doThrow;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.math.BigDecimal;

import com.schoolcrm.config.JwtConfig;
import com.schoolcrm.config.SecurityConfig;
import com.schoolcrm.controller.PayslipController;
import com.schoolcrm.controller.PrivateFileController;
import com.schoolcrm.controller.StudentDocumentController;
import com.schoolcrm.controller.StudentController;
import com.schoolcrm.controller.StaffAttendanceController;
import com.schoolcrm.dto.StudentResponse;
import com.schoolcrm.exception.StudentInUseException;
import com.schoolcrm.service.PayslipService;
import com.schoolcrm.service.PrivateFileService;
import com.schoolcrm.service.ReportEventPublisher;
import com.schoolcrm.service.StudentDocumentService;
import com.schoolcrm.service.StudentService;
import com.schoolcrm.service.StaffAttendanceService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(
    controllers = {
        StudentDocumentController.class,
        PrivateFileController.class,
        PayslipController.class,
        StudentController.class,
        StaffAttendanceController.class
    },
    properties = "app.jwt.secret=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
)
@Import({SecurityConfig.class, JwtConfig.class})
class DocumentApiSecurityTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private StudentDocumentService documents;

    @MockitoBean
    private PrivateFileService files;

    @MockitoBean
    private PayslipService payslips;

    @MockitoBean
    private StudentService students;

    @MockitoBean
    private StaffAttendanceService staffAttendance;

    @MockitoBean
    private ReportEventPublisher reportEvents;

    @Test
    void staffAttendanceIsAdminOnly() throws Exception {

        var admin = jwt().authorities(
            new SimpleGrantedAuthority("ROLE_ADMIN")
        );

        var office = jwt().authorities(
            new SimpleGrantedAuthority("ROLE_OFFICE")
        );

        var teacher = jwt().authorities(
            new SimpleGrantedAuthority("ROLE_TEACHER")
        );

        String path = "/api/staff/attendance-register";

        mvc.perform(
            get(path)
                .param("date", "2026-12-03")
                .with(office)
        ).andExpect(status().isForbidden());

        mvc.perform(
            get(path)
                .param("date", "2026-12-03")
                .with(teacher)
        ).andExpect(status().isForbidden());

        mvc.perform(
            get(path)
                .param("date", "2026-12-03")
                .with(admin)
        ).andExpect(status().isOk());

        mvc.perform(
            post(path)
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"date\":\"2026-12-03\",\"records\":[{\"staffId\":7,\"status\":\"Absent\"}]}"
                )
                .with(admin)
        ).andExpect(status().isNoContent());
    }

    @Test
    void onlyAdminCanMarkStudentAsLeft() throws Exception {

        var admin = jwt().authorities(
            new SimpleGrantedAuthority("ROLE_ADMIN")
        );

        var office = jwt().authorities(
            new SimpleGrantedAuthority("ROLE_OFFICE")
        );

        var teacher = jwt().authorities(
            new SimpleGrantedAuthority("ROLE_TEACHER")
        );

        StudentResponse response = new StudentResponse();
        response.setStatus("Left");

        when(students.archiveStudent(7L))
            .thenReturn(response);

        mvc.perform(
            patch("/api/students/7/archive")
                .with(office)
        ).andExpect(status().isForbidden());

        mvc.perform(
            patch("/api/students/7/archive")
                .with(teacher)
        ).andExpect(status().isForbidden());

        mvc.perform(
            patch("/api/students/7/archive")
                .with(admin)
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("Left"));

        verify(students).archiveStudent(7L);
    }

    @Test
    void onlyAdminCanDeleteAndLinkedRecordsReturnConflict()
            throws Exception {

        var admin = jwt().authorities(
            new SimpleGrantedAuthority("ROLE_ADMIN")
        );

        var office = jwt().authorities(
            new SimpleGrantedAuthority("ROLE_OFFICE")
        );

        var teacher = jwt().authorities(
            new SimpleGrantedAuthority("ROLE_TEACHER")
        );

        mvc.perform(
            delete("/api/students/7")
                .with(office)
        ).andExpect(status().isForbidden());

        mvc.perform(
            delete("/api/students/7")
                .with(teacher)
        ).andExpect(status().isForbidden());

        mvc.perform(
            delete("/api/students/7")
                .with(admin)
        ).andExpect(status().isNoContent());

        doThrow(new StudentInUseException())
            .when(students)
            .deleteStudent(8L);

        mvc.perform(
            delete("/api/students/8")
                .with(admin)
        )
        .andExpect(status().isConflict())
        .andExpect(
            jsonPath("$.error").value(
                org.hamcrest.Matchers.containsString("linked")
            )
        );
    }

    @Test
    void studentCreationAcceptsParentDetailsAndValidatesParentName()
            throws Exception {

        var office = jwt()
            .jwt(token -> token.subject("office"))
            .authorities(
                new SimpleGrantedAuthority("ROLE_OFFICE")
            );

        StudentResponse response = new StudentResponse();
        response.setParentId(8L);
        response.setParentName("Kavitha");
        response.setGender("Girl");
        response.setAdmissionNumber("ADM-123");
        response.setGuardianRelationship("Mother");
        response.setNotes("Notes");

        when(students.createStudent(any()))
            .thenReturn(response);

        mvc.perform(
            post("/api/students")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"studentName":"Meera","status":"Active","gender":"Girl",
                     "admissionNumber":"ADM-123","guardianRelationship":"Mother","notes":"Notes",
                     "parentDetails":{"name":"Kavitha","phone":"9876543210"}}
                    """)
                .with(office)
        )
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.parentName").value("Kavitha"))
        .andExpect(jsonPath("$.gender").value("Girl"))
        .andExpect(jsonPath("$.admissionNumber").value("ADM-123"))
        .andExpect(jsonPath("$.guardianRelationship").value("Mother"))
        .andExpect(jsonPath("$.notes").value("Notes"));

        verify(students).createStudent(
            org.mockito.ArgumentMatchers.argThat(
                request ->
                    request.getParentId() == null
                    && request.getParentDetails().name().equals("Kavitha")
                    && request.getParentDetails().phone().equals("9876543210")
                    && request.getGender().equals("Girl")
                    && request.getAdmissionNumber().equals("ADM-123")
                    && request.getGuardianRelationship().equals("Mother")
                    && request.getNotes().equals("Notes")
            )
        );

        mvc.perform(
            post("/api/students")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"studentName":"Meera","status":"Active","parentDetails":{"name":" "}}
                    """)
                .with(office)
        ).andExpect(status().isBadRequest());
    }

    @Test
    void officeUploadPassesAuthenticatedOwnerAndReturnsDocument()
            throws Exception {

        MockMultipartFile file = new MockMultipartFile(
            "file",
            "birth.pdf",
            "application/pdf",
            "%PDF-test".getBytes(
                java.nio.charset.StandardCharsets.UTF_8
            )
        );

        when(
            documents.upload(
                eq("alice"),
                eq(7L),
                eq("birth"),
                any()
            )
        ).thenReturn(
            new StudentDocumentService.Document(
                "7",
                "birth",
                "birth.pdf",
                "key",
                "application/pdf",
                file.getSize(),
                Instant.parse("2026-12-03T00:00:00Z")
            )
        );

        mvc.perform(
            multipart("/api/students/7/documents/birth")
                .file(file)
                .with(
                    jwt()
                        .jwt(token -> token.subject("alice"))
                        .authorities(
                            new SimpleGrantedAuthority("ROLE_OFFICE")
                        )
                )
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.student_id").value("7"))
        .andExpect(jsonPath("$.file_name").value("birth.pdf"));

        verify(
            documents
        ).upload(eq("alice"), eq(7L), eq("birth"), any());
    }

    @Test
    void teacherCannotUploadOrAccessAdminFiles() throws Exception {

        MockMultipartFile file = new MockMultipartFile(
            "file",
            "birth.pdf",
            "application/pdf",
            "%PDF-test".getBytes(
                java.nio.charset.StandardCharsets.UTF_8
            )
        );

        var teacher = jwt()
            .jwt(token -> token.subject("teacher"))
            .authorities(
                new SimpleGrantedAuthority("ROLE_TEACHER")
            );

        mvc.perform(
            multipart("/api/students/7/documents/birth")
                .file(file)
                .with(teacher)
        ).andExpect(status().isForbidden());

        mvc.perform(
            get("/api/staff/files/123/url")
                .with(teacher)
        ).andExpect(status().isForbidden());

        mvc.perform(
            get("/api/expenses/attachments/123/url")
                .with(teacher)
        ).andExpect(status().isForbidden());

        mvc.perform(
            get("/api/staff/7/payslips")
                .with(teacher)
        ).andExpect(status().isForbidden());

        mvc.perform(
            get("/api/students/7/documents")
        ).andExpect(status().isUnauthorized());
    }

    @Test
    void adminPayslipAcceptsFrontendJsonAndReturnsRevision()
            throws Exception {

        var snapshot = new PayslipService.Snapshot(
            "2026-12",
            "2026-12-03",
            "Cash",
            new PayslipService.StaffSnapshot(
                "7",
                "E7",
                "Test",
                "Teacher",
                "",
                ""
            ),
            new PayslipService.SalaryParts(
                BigDecimal.valueOf(100),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.ZERO
            ),
            BigDecimal.valueOf(100),
            BigDecimal.ZERO,
            BigDecimal.valueOf(100)
        );

        when(
            payslips.create(eq(7L), eq("alice"), any())
        ).thenReturn(
            new PayslipService.Payslip(
                "id",
                "7",
                "2026-12",
                1,
                snapshot,
                "",
                Instant.parse("2026-12-03T00:00:00Z")
            )
        );

        String body = """
            {"snapshot":{"month":"2026-12","paymentDate":"2026-12-03","paymentMode":"Cash",
            "staff":{"id":"7","employeeId":"E7","name":"Test","role":"Teacher","department":"","joined":""},
            "salary":{"basic":100,"allowances":0,"bonus":0,"attendanceDeduction":0,
            "leaveDeduction":0,"otherDeduction":0,"advance":0},
            "gross":100,"totalDeductions":0,"net":100},"existingRevision":0,"reason":""}
            """;

        mvc.perform(
            post("/api/staff/7/payslips")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(
                    jwt()
                        .jwt(token -> token.subject("alice"))
                        .authorities(
                            new SimpleGrantedAuthority("ROLE_ADMIN")
                        )
                )
        )
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.staff_id").value("7"))
        .andExpect(jsonPath("$.revision").value(1))
        .andExpect(jsonPath("$.snapshot.salary.basic").value(100));

        verify(
            payslips
        ).create(
            7L,
            "alice",
            new PayslipService.CreateRequest(snapshot, 0, "")
        );
    }
}
