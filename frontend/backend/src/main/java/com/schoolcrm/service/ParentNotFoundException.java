
package com.schoolcrm.service;

@SuppressWarnings("serial")
public class ParentNotFoundException extends RuntimeException {

    public ParentNotFoundException(String message) {
        super(message);
    }
}
