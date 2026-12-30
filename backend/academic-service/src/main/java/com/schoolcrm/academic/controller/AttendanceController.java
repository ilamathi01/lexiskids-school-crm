package com.schoolcrm.academic.controller;

import com.schoolcrm.academic.dto.AttendanceRequest;
import com.schoolcrm.academic.dto.ClassAttendanceRequest;
import com.schoolcrm.academic.entity.Attendance;
import com.schoolcrm.academic.service.AttendanceService;
import com.schoolcrm.academic.service.ReportEventPublisher;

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
    private final ReportEventPublisher events;

    public AttendanceController(AttendanceService service, ReportEventPublisher events) {
        this.service = service;
        this.events = events;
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

    @PostMapping("/class-register")
    public ResponseEntity<List<Attendance>> saveClassRegister(
            @Valid @RequestBody ClassAttendanceRequest request) {
        List<Attendance> saved = service.saveClass(request);
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping
    public ResponseEntity<Attendance> create(@Valid @RequestBody AttendanceRequest request) {
        Attendance saved = service.save(toEntity(request));
        events.publish();
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public Attendance update(@PathVariable Long id, @Valid @RequestBody AttendanceRequest request) {
        Attendance saved = service.update(id, toEntity(request));
        events.publish();
        return saved;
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
        events.publish();
        return ResponseEntity.noContent().build();
    }
}
