package com.schoolcrm.finance.controller;

import java.io.IOException;
import java.util.Map;

import com.schoolcrm.common.storage.PrivateFileService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/expenses/attachments")
public class ExpenseAttachmentController {

    private final PrivateFileService files;

    public ExpenseAttachmentController(PrivateFileService files) {
        this.files = files;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> upload(
            Authentication authentication,
            @RequestParam("file") MultipartFile file) throws IOException {
        String id = files.upload(owner(authentication), "expense", false, file);
        return Map.of("id", id);
    }

    @GetMapping("/{id}/url")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> signedUrl(
            Authentication authentication,
            @PathVariable String id) {
        String owner = owner(authentication);
        files.assertOwned(owner, "expense", id);
        return Map.of("url", files.signedUrl(owner, "expense", id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(
            Authentication authentication,
            @PathVariable String id) {
        files.deleteOwned(owner(authentication), "expense", id);
        return ResponseEntity.noContent().build();
    }

    private String owner(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            throw new AccessDeniedException("Authentication required");
        }
        return authentication.getName();
    }
}
