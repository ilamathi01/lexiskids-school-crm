package com.schoolcrm.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record FeePaymentRequest(
        @NotNull(message = "Payment amount is required")
        @DecimalMin(value = "0.01", message = "Payment amount must be greater than zero")
        BigDecimal amount,
        String notes,
        LocalDateTime paymentDate,
        @NotBlank(message = "Payment method is required")
        String paymentMethod,
        String receiptNumber,
        String transactionReference,
        @NotNull(message = "Fee structure is required")
        @Positive(message = "Fee structure ID must be positive")
        Long feeStructureId,
        @NotNull(message = "Student is required")
        @Positive(message = "Student ID must be positive")
        Long studentId) {
}