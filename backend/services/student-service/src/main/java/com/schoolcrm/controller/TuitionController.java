
package com.schoolcrm.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.schoolcrm.student.entity.TuitionProgram;
import com.schoolcrm.service.TuitionProgramService;

@RestController
@RequestMapping("/api/tuition")
public class TuitionController {

    private final TuitionProgramService programService;

    public TuitionController(TuitionProgramService programService) {
        this.programService = programService;
    }

    @GetMapping("/programs")
    public ResponseEntity<List<TuitionProgram>> getPrograms() {
        return ResponseEntity.ok(
                programService.getActivePrograms());
    }
}
