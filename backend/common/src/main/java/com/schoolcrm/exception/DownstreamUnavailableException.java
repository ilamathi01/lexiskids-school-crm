package com.schoolcrm.exception;

/** A dependency owned by another service could not answer; callers should retry later. */
public class DownstreamUnavailableException extends RuntimeException {

    public DownstreamUnavailableException(String service, Throwable cause) {
        super(service + " is unavailable", cause);
    }
}
