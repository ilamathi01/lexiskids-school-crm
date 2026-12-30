package com.schoolcrm.academic.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record AttendanceRequest(
        @NotNull(message = "Attendance date is required")
        LocalDate attendanceDate,
        @NotNull(message = "Student ID is required")
        @Positive(message = "Student ID must be positive")
        Long studentId,
        @NotBlank(message = "Attendance status is required")
        @Pattern(
                regexp = "(?i)PRESENT|ABSENT|LEAVE|LATE",
                message = "Attendance status must be PRESENT, ABSENT, LEAVE, or LATE")
        String status,
        @Size(max = 500, message = "Remarks are too long")
        String remarks,
        @Size(max = 100, message = "Class name is too long")
        String className,
        @Size(max = 10, message = "Check-in time is too long")
        String checkInTime,
        @Size(max = 10, message = "Check-out time is too long")
        String checkOutTime) {
}