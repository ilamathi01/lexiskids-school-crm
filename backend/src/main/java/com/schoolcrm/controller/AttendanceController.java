package com.schoolcrm.controller;

import com.schoolcrm.entity.Attendance;
import com.schoolcrm.service.AttendanceService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/attendance")
@CrossOrigin(origins = "*")
public class AttendanceController {
    private final AttendanceService service;

    public AttendanceController(AttendanceService service) {
        this.service = service;
    }

    @GetMapping
    public List<Attendance> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public Attendance getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @GetMapping("/summary")
    public java.util.Map<String, Object> getSummary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.getAttendanceSummary(date != null ? date : LocalDate.now());
    }

    @GetMapping("/date/{date}")
    public List<Attendance> byDate(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.byDate(date);
    }

    @GetMapping("/class/{className}")
    public List<Attendance> byClass(
            @PathVariable String className,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.byClassAndDate(className, date != null ? date : LocalDate.now());
    }

    @GetMapping("/daycare")
    public List<Attendance> daycare(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.byDateAndType(date != null ? date : LocalDate.now(), "DAYCARE");
    }

    @GetMapping("/student/{studentId}")
    public List<Attendance> byStudent(@PathVariable Long studentId) {
        return service.byStudent(studentId);
    }

    @PostMapping
    public ResponseEntity<Attendance> create(@RequestBody Attendance attendance) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.save(attendance));
    }

    @PostMapping("/bulk")
    public ResponseEntity<List<Attendance>> createBulk(@RequestBody List<Attendance> attendances) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.saveBulk(attendances));
    }

    @PutMapping("/{id}")
    public Attendance update(@PathVariable Long id, @RequestBody Attendance attendance) {
        return service.update(id, attendance);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
