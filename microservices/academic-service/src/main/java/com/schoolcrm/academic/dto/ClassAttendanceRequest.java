package com.schoolcrm.academic.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Request to save a class register in one transaction. */
public class ClassAttendanceRequest {

    @NotNull(message = "Attendance date is required")
    private LocalDate date;

    @NotBlank(message = "Class name is required")
    @Size(max = 100, message = "Class name is too long")
    private String className;

    @NotEmpty(message = "At least one attendance record is required")
    private List<@Valid Mark> records;

    public ClassAttendanceRequest() {
    }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }
    public List<Mark> getRecords() { return records; }
    public void setRecords(List<Mark> records) { this.records = records; }

    public static class Mark {

        @NotNull(message = "Student ID is required")
        @Positive(message = "Student ID must be positive")
        private Long studentId;

        @NotBlank(message = "Attendance status is required")
        @Pattern(
                regexp = "(?i)PRESENT|ABSENT|LEAVE|LATE",
                message = "Attendance status must be PRESENT, ABSENT, LEAVE, or LATE")
        private String status;

        @Size(max = 500, message = "Remarks are too long")
        private String remarks;

        public Mark() {
        }

        public Long getStudentId() { return studentId; }
        public void setStudentId(Long studentId) { this.studentId = studentId; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getRemarks() { return remarks; }
        public void setRemarks(String remarks) { this.remarks = remarks; }
    }
}
