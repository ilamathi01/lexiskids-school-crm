package com.schoolcrm.hr.service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import com.schoolcrm.hr.repository.StaffRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StaffAttendanceService {

    private static final Set<String> STATUSES =
            Set.of("PRESENT", "ABSENT", "LEAVE", "LATE");

    private final JdbcTemplate jdbc;
    private final StaffRepository staff;

    public record Mark(Long staffId, String status) {}

    public record Register(LocalDate date, List<Mark> records) {}

    public record StaffAttendanceSummary(Long staffId, int present, int absent, int leave, int late) {}

    public StaffAttendanceService(JdbcTemplate jdbc, StaffRepository staff) {
        this.jdbc = jdbc;
        this.staff = staff;
    }

    @Transactional(readOnly = true)
    public List<Mark> byDate(LocalDate date) {
        if (date == null) {
            throw new IllegalArgumentException("Attendance date is required");
        }

        return jdbc.query(
                """
                SELECT staff_id, status
                FROM crm_staff_attendance
                WHERE attendance_date = ?
                ORDER BY staff_id
                """,
                (row, index) -> new Mark(
                        row.getLong("staff_id"),
                        row.getString("status")
                ),
                date
        );
    }

    @Transactional
    public void save(Register register) {

        if (register == null
                || register.date() == null
                || register.records() == null
                || register.records().isEmpty()) {
            throw new IllegalArgumentException(
                    "Date and attendance records are required"
            );
        }

        Set<Long> ids = new HashSet<>();

        for (Mark mark : register.records()) {

            if (mark == null
                    || mark.staffId() == null
                    || mark.staffId() <= 0
                    || mark.status() == null
                    || !STATUSES.contains(
                            mark.status().trim().toUpperCase(Locale.ROOT)
                    )) {
                throw new IllegalArgumentException(
                        "Invalid staff attendance"
                );
            }

            if (!ids.add(mark.staffId())) {
                throw new IllegalArgumentException(
                        "Duplicate staff member"
                );
            }
        }

        ids.stream().sorted().forEach(id ->
                staff.findByIdForUpdate(id)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Staff not found: " + id
                                )
                        )
        );

        for (Mark mark : register.records()) {

            jdbc.update(
                    """
                    INSERT INTO crm_staff_attendance
                        (staff_id, attendance_date, status)
                    VALUES (?, ?, ?)
                    ON CONFLICT (staff_id, attendance_date)
                    DO UPDATE SET status = EXCLUDED.status
                    """,
                    mark.staffId(),
                    register.date(),
                    mark.status().trim().toUpperCase(Locale.ROOT)
            );
        }
    }

    @Transactional
    public void delete(Long staffId, LocalDate date) {

        if (staffId == null || staffId <= 0) {
            throw new IllegalArgumentException(
                    "Valid staff ID is required"
            );
        }

        if (date == null) {
            throw new IllegalArgumentException(
                    "Attendance date is required"
            );
        }

        int deletedRows = jdbc.update(
                """
                DELETE FROM crm_staff_attendance
                WHERE staff_id = ?
                AND attendance_date = ?
                """,
                staffId,
                date
        );

        if (deletedRows == 0) {
            throw new IllegalArgumentException(
                    "Staff attendance record not found"
            );
        }
    }

    @Transactional(readOnly = true)
    public List<StaffAttendanceSummary> monthlySummary(YearMonth month) {
        YearMonth target = month == null ? YearMonth.now() : month;
        LocalDate start = target.atDay(1);
        LocalDate end = target.plusMonths(1).atDay(1);

        return jdbc.query(
                """
                SELECT staff_id,
                       COUNT(*) FILTER (WHERE UPPER(status) = 'PRESENT') AS present_count,
                       COUNT(*) FILTER (WHERE UPPER(status) = 'ABSENT') AS absent_count,
                       COUNT(*) FILTER (WHERE UPPER(status) = 'LEAVE') AS leave_count,
                       COUNT(*) FILTER (WHERE UPPER(status) = 'LATE') AS late_count
                FROM crm_staff_attendance
                WHERE attendance_date >= ? AND attendance_date < ?
                GROUP BY staff_id
                ORDER BY staff_id
                """,
                (row, index) -> new StaffAttendanceSummary(
                        row.getLong("staff_id"),
                        row.getInt("present_count"),
                        row.getInt("absent_count"),
                        row.getInt("leave_count"),
                        row.getInt("late_count")
                ),
                start,
                end
        );
    }
}
