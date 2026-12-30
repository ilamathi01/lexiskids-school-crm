package com.schoolcrm.hr.controller;

import java.io.IOException;
import java.util.Map;

import com.schoolcrm.common.storage.PrivateFileService;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/staff/files")
public class StaffFileController {

    private final PrivateFileService files;

    public StaffFileController(PrivateFileService files) {
        this.files = files;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> upload(
            Authentication authentication,
            @RequestParam(defaultValue = "false") boolean photo,
            @RequestParam("file") MultipartFile file) throws IOException {
        String id = files.upload(owner(authentication), "staff", photo, file);
        return Map.of("id", id);
    }

    @GetMapping("/{id}/url")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> signedUrl(
            Authentication authentication,
            @PathVariable String id) {
        String owner = owner(authentication);
        files.assertOwned(owner, "staff", id);
        return Map.of("url", files.signedUrl(owner, "staff", id));
    }

    private String owner(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            throw new AccessDeniedException("Authentication required");
        }
        return authentication.getName();
    }
}
