package com.schoolcrm.exception;

public class PayslipConflictException extends RuntimeException {
    public PayslipConflictException() {
        super("Payslip history changed. Reload and try again.");
    }
}
