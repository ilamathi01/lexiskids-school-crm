package com.schoolcrm.exception;

public class StudentInUseException extends RuntimeException {
    public StudentInUseException() {
        super("Cannot delete this student because attendance, fees, payments or documents are linked. Contact an administrator to review these records.");
    }
}
