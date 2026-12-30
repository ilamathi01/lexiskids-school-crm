package com.schoolcrm.academic.controller;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import com.schoolcrm.academic.service.StudentDocumentService;
import com.schoolcrm.academic.service.StudentDocumentService.Document;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/students/{studentId}/documents")
public class StudentDocumentController {
    private final StudentDocumentService service;

    public StudentDocumentController(StudentDocumentService service) {
        this.service = service;
    }

    @GetMapping
    public List<Document> list(Authentication authentication, @PathVariable long studentId) {
        return service.list(authentication.getName(), studentId);
    }

    @PostMapping("/{kind}")
    public Document upload(Authentication authentication, @PathVariable long studentId,
                           @PathVariable String kind, @RequestPart("file") MultipartFile file)
            throws IOException {
        return service.upload(authentication.getName(), studentId, kind, file);
    }

    @GetMapping("/{kind}/url")
    public Map<String, String> url(Authentication authentication, @PathVariable long studentId,
                                   @PathVariable String kind) {
        return Map.of("url", service.url(authentication.getName(), studentId, kind));
    }
}
