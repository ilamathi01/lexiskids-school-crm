package com.schoolcrm.exception;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.lang.reflect.Method;
import java.util.Map;

import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.core.MethodParameter;
import org.springframework.web.bind.MethodArgumentNotValidException;

class GlobalExceptionHandlerTest {

    @Test
    void doesNotReturnRawIllegalArgumentExceptionMessages() {
        GlobalExceptionHandler handler = new GlobalExceptionHandler();

        ResponseEntity<Map<String, String>> response =
                handler.handleBadRequest(new IllegalArgumentException("internal database detail"));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Invalid request", response.getBody().get("error"));
    }

    @Test
    void reportsStaffDeletionConflict() {
        ResponseEntity<Map<String, String>> response =
                new GlobalExceptionHandler().handleStaffInUse(new StaffInUseException());

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertEquals(new StaffInUseException().getMessage(), response.getBody().get("error"));
    }

    @Test
    void wrapsFieldValidationErrorsInTheStandardErrorShape() throws Exception {
        Method method = SampleRequest.class.getDeclaredMethod("submit", String.class);
        MethodParameter parameter = new MethodParameter(method, 0);
        BeanPropertyBindingResult bindingResult =
                new BeanPropertyBindingResult(new Object(), "request");
        bindingResult.addError(new FieldError("request", "amount", "Amount must be positive"));
        MethodArgumentNotValidException exception =
                new MethodArgumentNotValidException(parameter, bindingResult);

        ResponseEntity<Map<String, Object>> response =
                new GlobalExceptionHandler().handleValidation(exception);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Validation failed", response.getBody().get("error"));
        assertEquals(
                Map.of("amount", "Amount must be positive"),
                response.getBody().get("fields"));
    }

    private static class SampleRequest {
        @SuppressWarnings("unused")
        private void submit(String amount) {
        }
    }
}
