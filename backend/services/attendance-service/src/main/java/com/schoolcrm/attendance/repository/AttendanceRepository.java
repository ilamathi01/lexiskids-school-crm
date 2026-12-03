package com.schoolcrm.attendance.repository;

import com.schoolcrm.attendance.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByAttendanceDate(LocalDate attendanceDate);
    List<Attendance> findByStudentId(Long studentId);

    boolean existsByStudentId(Long studentId);
    List<Attendance> findByAttendanceDateAndClassName(LocalDate attendanceDate, String className);
    Optional<Attendance> findByAttendanceDateAndClassNameAndStudentId(
            LocalDate attendanceDate, String className, Long studentId);
}
