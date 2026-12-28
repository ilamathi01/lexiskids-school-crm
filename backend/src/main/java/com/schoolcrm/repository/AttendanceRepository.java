
package com.schoolcrm.repository;

import com.schoolcrm.entity.Attendance;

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

    // Existing methods
    List<Attendance> findByAttendanceDate(LocalDate attendanceDate);

    List<Attendance> findByStudentId(Long studentId);

    List<Attendance> findByAttendanceDateAndClassName(
        LocalDate attendanceDate,
        String className
    );

    Optional<Attendance> findByAttendanceDateAndClassNameAndStudentId(
        LocalDate attendanceDate,
        String className,
        Long studentId
    );

    // Dashboard: Today's present students
    @Query("""
        SELECT COUNT(a)
        FROM Attendance a
        WHERE a.attendanceDate = :today
          AND UPPER(a.status) = 'PRESENT'
    """)
    Long countTodayPresent(
        @Param("today") LocalDate today
    );

    // Dashboard: Today's present and late students
    @Query("""
        SELECT COUNT(a)
        FROM Attendance a
        WHERE a.attendanceDate = :today
          AND UPPER(a.status) IN ('PRESENT', 'LATE')
    """)
    Long countTodayPresentOrLate(
        @Param("today") LocalDate today
    );

    // Dashboard: Total attendance records today
    @Query("""
        SELECT COUNT(a)
        FROM Attendance a
        WHERE a.attendanceDate = :today
    """)
    Long countTodayAttendance(
        @Param("today") LocalDate today
    );
}
