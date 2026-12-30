package com.schoolcrm.finance.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "crm_daycare_attendance")
public class DaycareAttendanceRecord {
    @Id
    @Column(name = "id", length = 80, nullable = false)
    private String id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "attendance_date", nullable = false)
    private LocalDate attendanceDate;

    @Column(name = "payload", nullable = false, columnDefinition = "TEXT")
    private String payload;

    protected DaycareAttendanceRecord() {}

    public DaycareAttendanceRecord(String id, Long studentId, LocalDate attendanceDate, String payload) {
        this.id = id;
        this.studentId = studentId;
        this.attendanceDate = attendanceDate;
        this.payload = payload;
    }

    public String getId() { return id; }
    public Long getStudentId() { return studentId; }
    public LocalDate getAttendanceDate() { return attendanceDate; }
    public String getPayload() { return payload; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public void setAttendanceDate(LocalDate attendanceDate) { this.attendanceDate = attendanceDate; }
    public void setPayload(String payload) { this.payload = payload; }
}
