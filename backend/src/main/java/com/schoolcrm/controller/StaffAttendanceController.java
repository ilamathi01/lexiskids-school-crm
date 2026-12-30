package com.schoolcrm.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.schoolcrm.service.StaffAttendanceService;
import com.schoolcrm.service.StaffAttendanceService.Mark;
import com.schoolcrm.service.StaffAttendanceService.Register;

@RestController
public class StaffAttendanceController {

    private final StaffAttendanceService attendanceService;

    public StaffAttendanceController(
            StaffAttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @GetMapping({"/api/staff/attendance-register", "/api/staff-attendance"})
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Mark>> getAttendance(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date) {

        return ResponseEntity.ok(
                attendanceService.byDate(date)
        );
    }

    @PostMapping({"/api/staff/attendance-register", "/api/staff-attendance"})
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> saveAttendance(
            @RequestBody Register register) {

        attendanceService.save(register);

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping({"/api/staff/attendance-register", "/api/staff-attendance"})
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteAttendance(
            @RequestParam Long staffId,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date) {

        attendanceService.delete(staffId, date);

        return ResponseEntity.noContent().build();
    }
}
