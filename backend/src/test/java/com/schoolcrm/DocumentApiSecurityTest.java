package com.schoolcrm;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.math.BigDecimal;

import com.schoolcrm.config.JwtConfig;
import com.schoolcrm.config.SecurityConfig;
import com.schoolcrm.controller.PayslipController;
import com.schoolcrm.controller.PrivateFileController;
import com.schoolcrm.controller.StudentDocumentController;
import com.schoolcrm.service.PayslipService;
import com.schoolcrm.service.PrivateFileService;
import com.schoolcrm.service.StudentDocumentService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = {StudentDocumentController.class, PrivateFileController.class, PayslipController.class},
        properties = "app.jwt.secret=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=")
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

    @Test
    void officeUploadPassesAuthenticatedOwnerAndReturnsDocument() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "birth.pdf", "application/pdf",
                "%PDF-test".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        when(documents.upload(eq("alice"), eq(7L), eq("birth"), any())).thenReturn(
                new StudentDocumentService.Document("7", "birth", "birth.pdf", "key",
                        "application/pdf", file.getSize(), Instant.parse("2026-12-03T00:00:00Z")));

        mvc.perform(multipart("/api/students/7/documents/birth").file(file)
                .with(jwt().jwt(token -> token.subject("alice"))
                        .authorities(new SimpleGrantedAuthority("ROLE_OFFICE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.student_id").value("7"))
                .andExpect(jsonPath("$.file_name").value("birth.pdf"));
        verify(documents).upload(eq("alice"), eq(7L), eq("birth"), any());
    }

    @Test
    void teacherCannotUploadOrAccessAdminFiles() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "birth.pdf", "application/pdf",
                "%PDF-test".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        var teacher = jwt().jwt(token -> token.subject("teacher"))
                .authorities(new SimpleGrantedAuthority("ROLE_TEACHER"));
        mvc.perform(multipart("/api/students/7/documents/birth").file(file).with(teacher))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/staff/files/123/url").with(teacher))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/expenses/attachments/123/url").with(teacher))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/staff/7/payslips").with(teacher))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/students/7/documents")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminPayslipAcceptsFrontendJsonAndReturnsRevision() throws Exception {
        var snapshot = new PayslipService.Snapshot("2026-12", "2026-12-03", "Cash",
                new PayslipService.StaffSnapshot("7", "E7", "Test", "Teacher", "", ""),
                new PayslipService.SalaryParts(BigDecimal.valueOf(100), BigDecimal.ZERO, BigDecimal.ZERO,
                        BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO),
                BigDecimal.valueOf(100), BigDecimal.ZERO, BigDecimal.valueOf(100));
        when(payslips.create(eq(7L), eq("alice"), any())).thenReturn(
                new PayslipService.Payslip("id", "7", "2026-12", 1, snapshot, "",
                        Instant.parse("2026-12-03T00:00:00Z")));
        String body = """
                {"snapshot":{"month":"2026-12","paymentDate":"2026-12-03","paymentMode":"Cash",
                "staff":{"id":"7","employeeId":"E7","name":"Test","role":"Teacher","department":"","joined":""},
                "salary":{"basic":100,"allowances":0,"bonus":0,"attendanceDeduction":0,
                "leaveDeduction":0,"otherDeduction":0,"advance":0},
                "gross":100,"totalDeductions":0,"net":100},"existingRevision":0,"reason":""}
                """;
        mvc.perform(post("/api/staff/7/payslips").contentType(MediaType.APPLICATION_JSON).content(body)
                .with(jwt().jwt(token -> token.subject("alice"))
                        .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.staff_id").value("7"))
                .andExpect(jsonPath("$.revision").value(1))
                .andExpect(jsonPath("$.snapshot.salary.basic").value(100));
        verify(payslips).create(7L, "alice", new PayslipService.CreateRequest(snapshot, 0, ""));
    }
}
