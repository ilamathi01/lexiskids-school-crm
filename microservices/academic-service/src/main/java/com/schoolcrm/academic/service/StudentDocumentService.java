package com.schoolcrm.academic.service;

import java.io.IOException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.schoolcrm.academic.repository.StudentRepository;
import com.schoolcrm.common.exception.StudentNotFoundException;
import com.schoolcrm.common.storage.S3DocumentStorage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class StudentDocumentService {
    private static final Logger LOG = LoggerFactory.getLogger(StudentDocumentService.class);
    private static final long FILE_LIMIT = 10L * 1024 * 1024;
    private static final Set<String> KINDS = Set.of("aadhaar", "birth", "photo", "guardian", "other");
    private static final Map<String, String> TYPES = Map.of(
            "pdf", "application/pdf", "png", "image/png",
            "jpg", "image/jpeg", "jpeg", "image/jpeg");

    public record Document(String student_id, String kind, String file_name, String file_path,
                           String content_type, long file_size, Instant uploaded_at) {}

    private final JdbcTemplate jdbc;
    private final StudentRepository students;
    private final S3DocumentStorage storage;

    public StudentDocumentService(JdbcTemplate jdbc, StudentRepository students, S3DocumentStorage storage) {
        this.jdbc = jdbc;
        this.students = students;
        this.storage = storage;
    }

    public List<Document> list(String owner, long studentId) {
        requireStudent(studentId);
        return jdbc.query("""
                SELECT student_id, kind, file_name, file_path, content_type, file_size, uploaded_at
                FROM crm_student_documents WHERE owner_name = ? AND student_id = ? ORDER BY kind
                """, (row, index) -> new Document(
                String.valueOf(row.getLong("student_id")), row.getString("kind"),
                row.getString("file_name"), row.getString("file_path"),
                row.getString("content_type"), row.getLong("file_size"),
                row.getTimestamp("uploaded_at").toInstant()), owner, studentId);
    }

    public Document upload(String owner, long studentId, String kind, MultipartFile file) throws IOException {
        requireStudent(studentId);
        if (!KINDS.contains(kind)) throw new IllegalArgumentException("Invalid document kind");
        String fileName = file.getOriginalFilename();
        if (fileName == null || fileName.isBlank() || fileName.length() > 255
                || fileName.contains("/") || fileName.contains("\\")) {
            throw new IllegalArgumentException("Invalid file name");
        }
        int dot = fileName.lastIndexOf('.');
        if (dot < 1) throw new IllegalArgumentException("Invalid document type");
        String extension = fileName.substring(dot + 1).toLowerCase(java.util.Locale.ROOT);
        String contentType = TYPES.get(extension);
        if (contentType == null || (file.getContentType() != null
                && !file.getContentType().isBlank()
                && !"application/octet-stream".equals(file.getContentType())
                && !contentType.equals(file.getContentType()))) {
            throw new IllegalArgumentException("Invalid document type");
        }
        if (file.isEmpty() || file.getSize() > FILE_LIMIT) {
            throw new IllegalArgumentException("Invalid document size");
        }
        byte[] bytes = file.getBytes();
        if (bytes.length == 0 || bytes.length > FILE_LIMIT || !matchesContent(bytes, contentType)) {
            throw new IllegalArgumentException("Invalid document contents");
        }
        String key = "student-documents/" + UUID.randomUUID();
        storage.upload(key, bytes, contentType);
        Instant uploadedAt = Instant.now();
        try {
            jdbc.update("""
                INSERT INTO crm_student_documents
                    (owner_name, student_id, kind, file_name, file_path, content_type, file_size, uploaded_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (owner_name, student_id, kind) DO UPDATE SET
                    file_name = EXCLUDED.file_name, file_path = EXCLUDED.file_path,
                    content_type = EXCLUDED.content_type, file_size = EXCLUDED.file_size,
                    uploaded_at = EXCLUDED.uploaded_at
                """, owner, studentId, kind, fileName, key, contentType, bytes.length, Timestamp.from(uploadedAt));
        } catch (DataAccessException exception) {
            LOG.error("Student document metadata save failed; unreferenced S3 object: {}", key, exception);
            throw exception;
        }
        return new Document(String.valueOf(studentId), kind, fileName, key, contentType, bytes.length, uploadedAt);
    }

    public String url(String owner, long studentId, String kind) {
        return list(owner, studentId).stream()
                .filter(document -> document.kind().equals(kind))
                .findFirst()
                .map(document -> storage.signedUrl(document.file_path()))
                .orElseThrow(() -> new IllegalArgumentException("Document not found"));
    }

    private void requireStudent(long studentId) {
        if (studentId <= 0 || !students.existsById(studentId)) {
            throw new StudentNotFoundException("Student not found: " + studentId);
        }
    }

    private boolean matchesContent(byte[] bytes, String contentType) {
        return switch (contentType) {
            case "application/pdf" -> startsWith(bytes, new byte[] {37, 80, 68, 70, 45});
            case "image/png" -> startsWith(bytes, new byte[] {(byte) 0x89, 80, 78, 71, 13, 10, 26, 10});
            case "image/jpeg" -> startsWith(bytes, new byte[] {(byte) 0xff, (byte) 0xd8, (byte) 0xff});
            default -> false;
        };
    }

    private boolean startsWith(byte[] bytes, byte[] prefix) {
        if (bytes.length < prefix.length) return false;
        for (int i = 0; i < prefix.length; i++) {
            if (bytes[i] != prefix[i]) return false;
        }
        return true;
    }
}
