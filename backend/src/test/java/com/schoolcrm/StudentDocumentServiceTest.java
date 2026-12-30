
package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import com.schoolcrm.repository.StudentRepository;
import com.schoolcrm.service.S3DocumentStorage;
import com.schoolcrm.service.StudentDocumentService;
import com.schoolcrm.service.StudentDocumentService.Document;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.mock.web.MockMultipartFile;

class StudentDocumentServiceTest {

    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final StudentRepository students = mock(StudentRepository.class);
    private final S3DocumentStorage storage = mock(S3DocumentStorage.class);

    private final StudentDocumentService service =
        new StudentDocumentService(jdbc, students, storage);

    @Test
    void storesDocumentUnderAuthenticatedOwnerAndSignsOnlyThatOwnersRecord()
            throws Exception {

        when(students.existsById(7L)).thenReturn(true);

        MockMultipartFile file = new MockMultipartFile(
            "file",
            "birth.pdf",
            "application/pdf",
            "%PDF-test".getBytes(
                java.nio.charset.StandardCharsets.UTF_8
            )
        );

        Document saved = service.upload(
            "alice",
            7L,
            "birth",
            file
        );

        verify(storage).upload(
            eq(saved.file_path()),
            any(byte[].class),
            eq("application/pdf")
        );

        verify(jdbc).update(
            anyString(),
            eq("alice"),
            eq(7L),
            eq("birth"),
            eq("birth.pdf"),
            eq(saved.file_path()),
            eq("application/pdf"),
            eq(9),
            any()
        );

        when(
            jdbc.query(
                anyString(),
                org.mockito.ArgumentMatchers.<RowMapper<Document>>any(),
                eq("alice"),
                eq(7L)
            )
        ).thenReturn(List.of(saved));

        when(storage.signedUrl(saved.file_path()))
            .thenReturn("signed-url");

        assertEquals(
            "signed-url",
            service.url("alice", 7L, "birth")
        );

        when(
            jdbc.query(
                anyString(),
                org.mockito.ArgumentMatchers.<RowMapper<Document>>any(),
                eq("bob"),
                eq(7L)
            )
        ).thenReturn(List.of());

        assertThrows(
            IllegalArgumentException.class,
            () -> service.url("bob", 7L, "birth")
        );

        verify(jdbc).query(
            contains("owner_name = ? AND student_id = ?"),
            org.mockito.ArgumentMatchers.<RowMapper<Document>>any(),
            eq("bob"),
            eq(7L)
        );
    }

    @Test
    void rejectsSpoofedFilesAndMissingStudentsBeforeUpload() {

        when(students.existsById(7L)).thenReturn(true);

        MockMultipartFile fake = new MockMultipartFile(
            "file",
            "birth.pdf",
            "application/pdf",
            "not a pdf".getBytes(
                java.nio.charset.StandardCharsets.UTF_8
            )
        );

        assertThrows(
            IllegalArgumentException.class,
            () -> service.upload("alice", 7L, "birth", fake)
        );

        assertThrows(
            RuntimeException.class,
            () -> service.upload("alice", 8L, "birth", fake)
        );

        verify(storage, never()).upload(
            anyString(),
            any(byte[].class),
            anyString()
        );

        verify(jdbc, never()).update(
            anyString(),
            any(),
            anyLong(),
            any(),
            any(),
            any(),
            any(),
            any(),
            any()
        );
    }
}
