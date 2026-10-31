package com.schoolcrm.service;

import com.schoolcrm.entity.Attendance;
import com.schoolcrm.repository.AttendanceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class AttendanceService {
    private final AttendanceRepository repository;

    public AttendanceService(AttendanceRepository repository) {
        this.repository = repository;
    }

    public List<Attendance> getAll() {
        return repository.findAll();
    }

    public Attendance getById(Long id) {
        return repository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Attendance not found: " + id));
    }

    @Transactional
    public Attendance save(Attendance attendance) {
        attendance.setId(null);
        validate(attendance);
        return repository.save(attendance);
    }

    @Transactional
    public Attendance update(Long id, Attendance data) {
        Attendance current = getById(id);
        current.setAttendanceDate(data.getAttendanceDate());
        current.setRemarks(data.getRemarks());
        current.setStatus(data.getStatus());
        current.setStudentId(data.getStudentId());
        current.setCheckInTime(data.getCheckInTime());
        current.setCheckOutTime(data.getCheckOutTime());
        validate(current);
        return repository.save(current);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(getById(id));
    }

    public List<Attendance> byDate(java.time.LocalDate date) {
        return repository.findByAttendanceDate(date);
    }

    public List<Attendance> byStudent(Long studentId) {
        return repository.findByStudentId(studentId);
    }

    private void validate(Attendance a) {
        if (a.getAttendanceDate() == null || a.getStudentId() == null
                || a.getStatus() == null || a.getStatus().isBlank()) {
            throw new IllegalArgumentException(
                "Attendance date, studentId and status are required");
        }
    }
}
