
package com.schoolcrm.academic.repository;

import com.schoolcrm.academic.entity.Attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository
        extends JpaRepository<Attendance, Long> {

    // Find attendance records for a specific date
    List<Attendance> findByAttendanceDate(LocalDate attendanceDate);

    // Find attendance records for a student
    List<Attendance> findByStudentId(Long studentId);

    // Find attendance records for a specific date and class
    List<Attendance> findByAttendanceDateAndClassName(
            LocalDate attendanceDate,
            String className
    );

    // Find a student's attendance record for a date and class
    Optional<Attendance> findFirstByAttendanceDateAndClassNameAndStudentIdOrderByIdAsc(
            LocalDate attendanceDate,
            String className,
            Long studentId
    );

    // Report: Find attendance records between two dates (inclusive)
    List<Attendance> findByAttendanceDateBetween(
            LocalDate startDate,
            LocalDate endDate
    );

    // Dashboard: Count students marked PRESENT today
    @Query("""
        SELECT COUNT(a)
        FROM Attendance a
        WHERE a.attendanceDate = :today
          AND UPPER(a.status) = 'PRESENT'
    """)
    Long countTodayPresent(
            @Param("today") LocalDate today
    );

    // Dashboard: Count students marked PRESENT or LATE today
    @Query("""
        SELECT COUNT(a)
        FROM Attendance a
        WHERE a.attendanceDate = :today
          AND UPPER(a.status) IN ('PRESENT', 'LATE')
    """)
    Long countTodayPresentOrLate(
            @Param("today") LocalDate today
    );

    // Dashboard: Count all attendance records today
    @Query("""
        SELECT COUNT(a)
        FROM Attendance a
        WHERE a.attendanceDate = :today
    """)
    Long countTodayAttendance(
            @Param("today") LocalDate today
    );
}
