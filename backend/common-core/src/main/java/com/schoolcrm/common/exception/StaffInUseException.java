package com.schoolcrm.common.exception;

public class StaffInUseException extends RuntimeException {
    public StaffInUseException() {
        super("This staff member has linked attendance, salary or class records. Review those records before deleting.");
    }
}
