
package com.schoolcrm.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_ATTENDANCE")
@JsonIgnoreProperties(ignoreUnknown = true)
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
    @JsonProperty("id")
    private Long id;

    @Column(name = "ATTENDANCE_DATE", nullable = false)
    @JsonProperty("date")
    @JsonAlias({"attendanceDate", "date"})
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate attendanceDate;

    @Column(name = "STUDENT_ID", nullable = false)
    @JsonProperty("studentId")
    private Long studentId;

    @Column(name = "STUDENT_NAME")
    @JsonProperty("name")
    @JsonAlias({"studentName", "name"})
    private String studentName;

    @Column(name = "CLASS_NAME")
    @JsonProperty("className")
    private String className;

    @Column(name = "ATTENDANCE_TYPE")
    @JsonProperty("attendanceType")
    private String attendanceType = "CLASS";

    @Column(name = "STATUS", nullable = false)
    @JsonProperty("status")
    private String status = "Present";

    @Column(name = "CHECK_IN_TIME")
    @JsonProperty("in")
    @JsonAlias({"checkInTime", "in"})
    private String checkInTime;

    @Column(name = "CHECK_OUT_TIME")
    @JsonProperty("out")
    @JsonAlias({"checkOutTime", "out"})
    private String checkOutTime;

    @Column(name = "REMARKS")
    @JsonProperty("remarks")
    private String remarks;

    public Attendance() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public LocalDate getAttendanceDate() {
        return attendanceDate;
    }

    public void setAttendanceDate(LocalDate attendanceDate) {
        this.attendanceDate = attendanceDate;
    }

    public LocalDate getDate() {
        return attendanceDate;
    }

    public void setDate(LocalDate date) {
        this.attendanceDate = date;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getName() {
        return studentName;
    }

    public void setName(String name) {
        this.studentName = name;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getAttendanceType() {
        return attendanceType;
    }

    public void setAttendanceType(String attendanceType) {
        this.attendanceType = attendanceType;
    }

    public String getCheckInTime() {
        return checkInTime;
    }

    public void setCheckInTime(String checkInTime) {
        this.checkInTime = checkInTime;
    }

    public String getIn() {
        return checkInTime;
    }

    public void setIn(String in) {
        this.checkInTime = in;
    }

    public String getCheckOutTime() {
        return checkOutTime;
    }

    public void setCheckOutTime(String checkOutTime) {
        this.checkOutTime = checkOutTime;
    }

    public String getOut() {
        return checkOutTime;
    }

    public void setOut(String out) {
        this.checkOutTime = out;
    }
}
