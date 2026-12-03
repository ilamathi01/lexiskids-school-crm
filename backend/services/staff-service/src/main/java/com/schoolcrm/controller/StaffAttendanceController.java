package com.schoolcrm.controller;

import java.time.LocalDate;
import java.util.List;

import com.schoolcrm.service.StaffAttendanceService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/staff/attendance-register")
public class StaffAttendanceController {
    private final StaffAttendanceService service;

    public StaffAttendanceController(StaffAttendanceService service) {
        this.service = service;
    }

    @GetMapping
    public List<StaffAttendanceService.Mark> byDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.byDate(date);
    }

    @PostMapping
    public ResponseEntity<Void> save(@RequestBody StaffAttendanceService.Register register) {
        service.save(register);
        return ResponseEntity.noContent().build();
    }
}
