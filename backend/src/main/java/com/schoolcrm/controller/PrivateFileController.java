package com.schoolcrm.controller;

import java.io.IOException;
import java.util.Map;

import com.schoolcrm.service.PrivateFileService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class PrivateFileController {
    private final PrivateFileService service;

    public PrivateFileController(PrivateFileService service) {
        this.service = service;
    }

    @PostMapping("/api/staff/files")
    public Map<String, String> uploadStaff(Authentication authentication,
                                           @RequestParam(defaultValue = "false") boolean photo,
                                           @RequestPart("file") MultipartFile file)
            throws IOException {
        return Map.of("id", service.upload(authentication.getName(), "staff", photo, file));
    }

    @GetMapping("/api/staff/files/{id}/url")
    public Map<String, String> staffUrl(Authentication authentication, @PathVariable String id) {
        return Map.of("url", service.signedUrl(authentication.getName(), "staff", id));
    }

    @PostMapping("/api/expenses/attachments")
    public Map<String, String> uploadExpense(Authentication authentication, @RequestPart("file") MultipartFile file)
            throws IOException {
        return Map.of("id", service.upload(authentication.getName(), "expense", false, file));
    }

    @DeleteMapping("/api/expenses/attachments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteExpense(Authentication authentication, @PathVariable String id) {
        service.deleteOwned(authentication.getName(), "expense", id);
    }

    @GetMapping("/api/expenses/attachments/{id}/url")
    public Map<String, String> expenseUrl(Authentication authentication, @PathVariable String id) {
        return Map.of("url", service.signedUrl(authentication.getName(), "expense", id));
    }
}
