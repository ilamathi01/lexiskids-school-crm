package com.schoolcrm.common.exception;

public class StudentInUseException extends RuntimeException {
    public StudentInUseException() {
        super("Cannot delete this student because attendance, fees, payments or documents are linked. Use Mark as Left to keep their records and remove them from active lists.");
    }
}
