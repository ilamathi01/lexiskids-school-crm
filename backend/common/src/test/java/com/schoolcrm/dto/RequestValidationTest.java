package com.schoolcrm.dto;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Set;
import java.util.stream.Collectors;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

import org.junit.jupiter.api.Test;

class RequestValidationTest {

    private final Validator validator =
            Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void rejectsInvalidAttendanceAndNestedClassRegisterFields() {
        AttendanceRequest attendance =
                new AttendanceRequest(null, 0L, "UNKNOWN", null, null, null, null);
        Set<String> attendanceFields = validator.validate(attendance).stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());

        assertTrue(attendanceFields.contains("attendanceDate"));
        assertTrue(attendanceFields.contains("studentId"));
        assertTrue(attendanceFields.contains("status"));

        ClassAttendanceRequest classRegister = new ClassAttendanceRequest();
        ClassAttendanceRequest.Mark mark = new ClassAttendanceRequest.Mark();
        mark.setStudentId(0L);
        mark.setStatus("UNKNOWN");
        classRegister.setDate(null);
        classRegister.setClassName(" ");
        classRegister.setRecords(java.util.List.of(mark));

        Set<String> registerFields = validator.validate(classRegister).stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());
        assertTrue(registerFields.contains("date"));
        assertTrue(registerFields.contains("className"));
        assertTrue(registerFields.contains("records[0].studentId"));
        assertTrue(registerFields.contains("records[0].status"));
    }

    @Test
    void rejectsInvalidFeePaymentFields() {
        FeePaymentRequest payment =
                new FeePaymentRequest(
                        null,
                        null,
                        null,
                        " ",
                        null,
                        null,
                        0L,
                        -1L);
        Set<String> fields = validator.validate(payment).stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());

        assertTrue(fields.contains("amount"));
        assertTrue(fields.contains("paymentMethod"));
        assertTrue(fields.contains("feeStructureId"));
        assertTrue(fields.contains("studentId"));
    }
}
