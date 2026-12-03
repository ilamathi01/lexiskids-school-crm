package com.schoolcrm.attendance.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_ATTENDANCE")
public class Attendance {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "attendance_seq"
    )
    @SequenceGenerator(
        name = "attendance_seq",
        sequenceName = "CRM_ATTENDANCE_SEQ",
        allocationSize = 1
    )
    @Column(name = "ID")
    private Long id;

    @Column(name = "ATTENDANCE_DATE", nullable = false)
    private LocalDate attendanceDate;

    @Column(name = "REMARKS")
    private String remarks;

    @Column(name = "STATUS", nullable = false)
    private String status;

    @Column(name = "STUDENT_ID", nullable = false)
    private Long studentId;

    @Column(name = "CLASS_NAME", length = 100)
    private String className;

    @Column(name = "CHECK_IN_TIME")
    private String checkInTime;

    @Column(name = "CHECK_OUT_TIME")
    private String checkOutTime;

    public Attendance() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public LocalDate getAttendanceDate() { return attendanceDate; }
    public void setAttendanceDate(LocalDate attendanceDate) { this.attendanceDate = attendanceDate; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }
    public String getCheckInTime() { return checkInTime; }
    public void setCheckInTime(String checkInTime) { this.checkInTime = checkInTime; }
    public String getCheckOutTime() { return checkOutTime; }
    public void setCheckOutTime(String checkOutTime) { this.checkOutTime = checkOutTime; }
}
