package com.schoolcrm.dto;

import java.time.LocalDate;
import java.util.List;

/** Request to save a class register in one transaction. */
public class ClassAttendanceRequest {

    private LocalDate date;
    private String className;
    private List<Mark> records;

    public ClassAttendanceRequest() {
    }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }
    public List<Mark> getRecords() { return records; }
    public void setRecords(List<Mark> records) { this.records = records; }

    public static class Mark {
        private Long studentId;
        private String status;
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
