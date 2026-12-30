package com.schoolcrm.finance.repository;

import com.schoolcrm.finance.entity.DaycareAttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface DaycareAttendanceRecordRepository extends JpaRepository<DaycareAttendanceRecord, String> {
    List<DaycareAttendanceRecord> findAllByOrderByAttendanceDateDesc();
    List<DaycareAttendanceRecord> findByAttendanceDateOrderByIdAsc(LocalDate attendanceDate);
    List<DaycareAttendanceRecord> findByAttendanceDateBetweenOrderByAttendanceDateDesc(
            LocalDate startDate, LocalDate endDate);
}
