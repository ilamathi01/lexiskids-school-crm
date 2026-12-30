package com.schoolcrm.academic.service;

import com.schoolcrm.academic.dto.ClassAttendanceRequest;
import com.schoolcrm.academic.entity.Attendance;
import com.schoolcrm.academic.repository.AttendanceRepository;
import com.schoolcrm.academic.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class AttendanceService {
    private static final Set<String> VALID_STATUSES = Set.of("PRESENT", "ABSENT", "LEAVE", "LATE");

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
        validate(attendance);
        attendance.setStatus(attendance.getStatus().trim().toUpperCase(Locale.ROOT));
        requireStudent(attendance.getStudentId());
        return repository.save(attendance);
    }

    /** Saves/re-saves all marks in a class register without duplicating a student's date record. */
    @Transactional
    public List<Attendance> saveClass(ClassAttendanceRequest request) {
        if (request == null || request.getDate() == null
                || request.getClassName() == null || request.getClassName().isBlank()
                || request.getRecords() == null) {
            throw new IllegalArgumentException("Date, className and attendance records are required");
        }

        String className = request.getClassName().trim();
        Set<Long> studentIds = new HashSet<>();
        List<Attendance> saved = new ArrayList<>();

        for (ClassAttendanceRequest.Mark mark : request.getRecords()) {
            if (mark == null || mark.getStudentId() == null) {
                throw new IllegalArgumentException("Every attendance mark must include a studentId");
            }
            if (!studentIds.add(mark.getStudentId())) {
                throw new IllegalArgumentException("Duplicate student in attendance register: " + mark.getStudentId());
            }
        }
        studentIds.stream().sorted().forEach(this::requireStudent);

        for (ClassAttendanceRequest.Mark mark : request.getRecords()) {
            String status = mark.getStatus() == null ? "" : mark.getStatus().trim().toUpperCase(Locale.ROOT);
            if (!VALID_STATUSES.contains(status)) {
                throw new IllegalArgumentException("Attendance status must be Present, Absent, Leave or Late");
            }
            Attendance attendance = repository
                    .findFirstByAttendanceDateAndClassNameAndStudentIdOrderByIdAsc(
                            request.getDate(), className, mark.getStudentId())
                    .orElseGet(Attendance::new);
            attendance.setAttendanceDate(request.getDate());
            attendance.setClassName(className);
            attendance.setStudentId(mark.getStudentId());
            attendance.setStatus(status);
            attendance.setRemarks(mark.getRemarks() == null ? null : mark.getRemarks().trim());
            saved.add(attendance);
        }

        return repository.saveAll(saved);
    }

    @Transactional
    public Attendance update(Long id, Attendance data) {
        validate(data);
        requireStudent(data.getStudentId());
        Attendance current = getById(id);
        current.setAttendanceDate(data.getAttendanceDate());
        current.setRemarks(data.getRemarks());
        current.setStatus(data.getStatus());
        current.setStudentId(data.getStudentId());
        current.setClassName(data.getClassName());
        current.setCheckInTime(data.getCheckInTime());
        current.setCheckOutTime(data.getCheckOutTime());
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
            throw new IllegalArgumentException("Attendance date, studentId and status are required");
        }
        if (!VALID_STATUSES.contains(a.getStatus().trim().toUpperCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Attendance status must be Present, Absent, Leave or Late");
        }
    }

    private void requireStudent(Long studentId) {
        studentRepository.findByIdForUpdate(studentId)
                .orElseThrow(() -> new IllegalArgumentException("Student not found: " + studentId));
    }
}
