package com.schoolcrm.finance.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.schoolcrm.finance.entity.TuitionProgram;
import com.schoolcrm.finance.service.TuitionProgramService;

@RestController
@RequestMapping("/api/tuition")
public class TuitionController {

    private final TuitionProgramService programService;

    public TuitionController(TuitionProgramService programService) {
        this.programService = programService;
    }

    @GetMapping("/programs")
    public ResponseEntity<List<TuitionProgram>> getPrograms() {
        return ResponseEntity.ok(programService.getActivePrograms());
    }

    @GetMapping("/programs/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<TuitionProgram>> getAllPrograms() {
        return ResponseEntity.ok(programService.getAllPrograms());
    }

    @GetMapping("/programs/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<TuitionProgram> getProgram(@PathVariable Long id) {
        return ResponseEntity.ok(programService.getProgram(id));
    }

    @PostMapping("/programs")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TuitionProgram> createProgram(
            @RequestBody TuitionProgram request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(programService.createProgram(request));
    }

    @PutMapping("/programs/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TuitionProgram> updateProgram(
            @PathVariable Long id,
            @RequestBody TuitionProgram request) {
        return ResponseEntity.ok(programService.updateProgram(id, request));
    }

    @DeleteMapping("/programs/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteProgram(@PathVariable Long id) {
        programService.deactivateProgram(id);
        return ResponseEntity.noContent().build();
    }
}
