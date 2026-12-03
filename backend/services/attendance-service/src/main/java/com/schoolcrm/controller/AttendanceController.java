package com.schoolcrm.controller;

import com.schoolcrm.dto.AttendanceRequest;
import com.schoolcrm.dto.ClassAttendanceRequest;
import com.schoolcrm.attendance.entity.Attendance;
import com.schoolcrm.service.AttendanceService;

import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {
    private final AttendanceService service;

    public AttendanceController(AttendanceService service) {
        this.service = service;
    }

    @GetMapping
    public List<Attendance> getAll() { return service.getAll(); }

    @GetMapping("/{id}")
    public Attendance getById(@PathVariable Long id) { return service.getById(id); }

    @GetMapping("/date/{date}")
    public List<Attendance> byDate(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.byDate(date);
    }

    @GetMapping("/student/{studentId}")
    public List<Attendance> byStudent(@PathVariable Long studentId) {
        return service.byStudent(studentId);
    }

    @GetMapping("/student/{studentId}/exists")
    public boolean existsForStudent(@PathVariable Long studentId) {
        return service.hasRecordsForStudent(studentId);
    }

    @PostMapping("/class-register")
    public ResponseEntity<List<Attendance>> saveClassRegister(
            @Valid @RequestBody ClassAttendanceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.saveClass(request));
    }

    @PostMapping
    public ResponseEntity<Attendance> create(@Valid @RequestBody AttendanceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.save(toEntity(request)));
    }

    @PutMapping("/{id}")
    public Attendance update(@PathVariable Long id, @Valid @RequestBody AttendanceRequest request) {
        return service.update(id, toEntity(request));
    }

    private Attendance toEntity(AttendanceRequest request) {
        Attendance attendance = new Attendance();
        attendance.setAttendanceDate(request.attendanceDate());
        attendance.setStudentId(request.studentId());
        attendance.setStatus(request.status());
        attendance.setRemarks(request.remarks());
        attendance.setClassName(request.className());
        attendance.setCheckInTime(request.checkInTime());
        attendance.setCheckOutTime(request.checkOutTime());
        return attendance;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
