package com.schoolcrm.common.storage;

import java.io.IOException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class PrivateFileService {
    private static final Logger LOG = LoggerFactory.getLogger(PrivateFileService.class);
    private static final long FILE_LIMIT = 10L * 1024 * 1024;
    private static final Set<String> KINDS = Set.of("staff", "expense");
    private static final Map<String, String> EXTENSIONS = Map.of(
            "pdf", "application/pdf", "jpg", "image/jpeg", "jpeg", "image/jpeg",
            "png", "image/png", "gif", "image/gif", "webp", "image/webp");
    private final JdbcTemplate jdbc;
    private final S3DocumentStorage storage;

    public PrivateFileService(JdbcTemplate jdbc, S3DocumentStorage storage) {
        this.jdbc = jdbc;
        this.storage = storage;
    }

    public String upload(String owner, String kind, boolean photo, MultipartFile file) throws IOException {
        if (!KINDS.contains(kind)) throw new IllegalArgumentException("Invalid file kind");
        String name = file.getOriginalFilename();
        if (name == null || name.isBlank() || name.length() > 255 || name.contains("/") || name.contains("\\")) {
            throw new IllegalArgumentException("Invalid file name");
        }
        if (file.isEmpty() || file.getSize() > FILE_LIMIT) throw new IllegalArgumentException("Invalid file size");
        byte[] bytes = file.getBytes();
        if (bytes.length == 0 || bytes.length > FILE_LIMIT) throw new IllegalArgumentException("Invalid file size");
        String contentType = safeContentType(bytes);
        int dot = name.lastIndexOf('.');
        String extension = dot < 0 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
        if (("expense".equals(kind) || photo)
                && (!contentType.equals(EXTENSIONS.get(extension))
                        || (photo && !contentType.startsWith("image/")))) {
            throw new IllegalArgumentException("Invalid file contents");
        }
        boolean inline = !"application/octet-stream".equals(contentType);
        UUID id = UUID.randomUUID();
        String key = kind + "-files/" + id;
        storage.upload(key, bytes, contentType);
        try {
            jdbc.update("""
                    INSERT INTO crm_private_files (id, owner_name, file_kind, object_key, inline_preview, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """, id, owner, kind, key, inline, Timestamp.from(Instant.now()));
        } catch (DataAccessException exception) {
            LOG.error("Private file metadata save failed; cleaning up S3 object: {}", key, exception);
            try {
                storage.delete(key);
            } catch (RuntimeException cleanupFailure) {
                exception.addSuppressed(cleanupFailure);
                LOG.error("Could not clean up unreferenced S3 object: {}", key, cleanupFailure);
            }
            throw exception;
        }
        return id.toString();
    }

    public void assertOwned(String owner, String kind, String fileId) {
        UUID id;
        try {
            id = UUID.fromString(fileId);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Invalid attachment reference.");
        }
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM crm_private_files
                WHERE id = ? AND owner_name = ? AND file_kind = ?
                """, Integer.class, id, owner, kind);
        if (count == null || count == 0) throw new IllegalArgumentException("Attachment not found.");
    }

    public void deleteOwned(String owner, String kind, String fileId) {
        UUID id;
        try {
            id = UUID.fromString(fileId);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Invalid attachment reference.");
        }
        List<String> keys = jdbc.query("""
                SELECT object_key FROM crm_private_files
                WHERE id = ? AND owner_name = ? AND file_kind = ?
                """, (row, index) -> row.getString("object_key"), id, owner, kind);
        if (keys.isEmpty()) return;
        storage.delete(keys.get(0));
        jdbc.update("DELETE FROM crm_private_files WHERE id = ? AND owner_name = ? AND file_kind = ?", id, owner, kind);
    }

    public String signedUrl(String owner, String kind, String fileId) {
        if (!KINDS.contains(kind)) throw new IllegalArgumentException("Invalid file kind");
        UUID id = UUID.fromString(fileId);
        List<String> urls = jdbc.query("""
                SELECT object_key, inline_preview FROM crm_private_files
                WHERE id = ? AND owner_name = ? AND file_kind = ?
                """, (row, index) -> storage.signedUrl(
                row.getString("object_key"), row.getBoolean("inline_preview")), id, owner, kind);
        if (urls.isEmpty()) throw new IllegalArgumentException("File not found");
        return urls.get(0);
    }

    private String safeContentType(byte[] bytes) {
        if (startsWith(bytes, new byte[] {37, 80, 68, 70, 45})) return "application/pdf";
        if (startsWith(bytes, new byte[] {(byte) 0x89, 80, 78, 71, 13, 10, 26, 10})) return "image/png";
        if (startsWith(bytes, new byte[] {(byte) 0xff, (byte) 0xd8, (byte) 0xff})) return "image/jpeg";
        if (startsWith(bytes, new byte[] {71, 73, 70, 56, 55, 97})
                || startsWith(bytes, new byte[] {71, 73, 70, 56, 57, 97})) return "image/gif";
        if (bytes.length >= 12 && startsWith(bytes, new byte[] {82, 73, 70, 70})
                && bytes[8] == 87 && bytes[9] == 69 && bytes[10] == 66 && bytes[11] == 80) return "image/webp";
        return "application/octet-stream";
    }

    private boolean startsWith(byte[] bytes, byte[] prefix) {
        if (bytes.length < prefix.length) return false;
        for (int i = 0; i < prefix.length; i++) {
            if (bytes[i] != prefix[i]) return false;
        }
        return true;
    }
}
