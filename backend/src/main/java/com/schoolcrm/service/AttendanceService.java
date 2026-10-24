package com.schoolcrm.service;

import com.schoolcrm.entity.Attendance;
import com.schoolcrm.repository.AttendanceRepository;
import com.schoolcrm.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AttendanceService {
    private final AttendanceRepository repository;
    private final StudentRepository studentRepository;

    public AttendanceService(AttendanceRepository repository, StudentRepository studentRepository) {
        this.repository = repository;
        this.studentRepository = studentRepository;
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
        if (attendance.getAttendanceDate() == null) {
            attendance.setAttendanceDate(LocalDate.now());
        }
        enrichStudentInfo(attendance);
        validate(attendance);
        return repository.save(attendance);
    }

    @Transactional
    public List<Attendance> saveBulk(List<Attendance> attendances) {
        if (attendances == null || attendances.isEmpty()) {
            return new ArrayList<>();
        }
        for (Attendance a : attendances) {
            if (a.getAttendanceDate() == null) {
                a.setAttendanceDate(LocalDate.now());
            }
            enrichStudentInfo(a);
            validate(a);
        }
        return repository.saveAll(attendances);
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
        if (data.getStudentName() != null) {
            current.setStudentName(data.getStudentName());
        }
        if (data.getClassName() != null) {
            current.setClassName(data.getClassName());
        }
        if (data.getAttendanceType() != null) {
            current.setAttendanceType(data.getAttendanceType());
        }
        enrichStudentInfo(current);
        validate(current);
        return repository.save(current);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(getById(id));
    }

    public List<Attendance> byDate(LocalDate date) {
        return repository.findByAttendanceDate(date);
    }

    public List<Attendance> byClassAndDate(String className, LocalDate date) {
        return repository.findByAttendanceDateAndClassName(date, className);
    }

    public List<Attendance> byDateAndType(LocalDate date, String attendanceType) {
        return repository.findByAttendanceDateAndAttendanceType(date, attendanceType);
    }

    public List<Attendance> byStudent(Long studentId) {
        return repository.findByStudentId(studentId);
    }

    public Map<String, Object> getAttendanceSummary(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        List<Attendance> records = repository.findByAttendanceDate(targetDate);

        long present = records.stream().filter(r -> "Present".equalsIgnoreCase(r.getStatus())).count();
        long absent = records.stream().filter(r -> "Absent".equalsIgnoreCase(r.getStatus())).count();
        long leave = records.stream().filter(r -> "Leave".equalsIgnoreCase(r.getStatus())).count();
        long late = records.stream().filter(r -> "Late".equalsIgnoreCase(r.getStatus())).count();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("date", targetDate);
        summary.put("present", present);
        summary.put("absent", absent);
        summary.put("leave", leave);
        summary.put("late", late);
        summary.put("total", records.size());
        return summary;
    }

    private void enrichStudentInfo(Attendance a) {
        if (a.getStudentId() != null && (a.getStudentName() == null || a.getClassName() == null)) {
            studentRepository.findById(a.getStudentId()).ifPresent(s -> {
                if (a.getStudentName() == null) {
                    a.setStudentName(s.getStudentName());
                }
                if (a.getClassName() == null) {
                    a.setClassName(s.getClassName());
                }
            });
        }
    }

    private void validate(Attendance a) {
        if (a.getAttendanceDate() == null || a.getStudentId() == null
                || a.getStatus() == null || a.getStatus().isBlank()) {
            throw new IllegalArgumentException(
                "Attendance date, studentId and status are required");
        }
    }
}
