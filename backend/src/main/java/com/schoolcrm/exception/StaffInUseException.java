package com.schoolcrm.exception;

public class StaffInUseException extends RuntimeException {
    public StaffInUseException() {
        super("This staff member has linked salary or class records. Remove or reassign those records before deleting.");
    }
}
