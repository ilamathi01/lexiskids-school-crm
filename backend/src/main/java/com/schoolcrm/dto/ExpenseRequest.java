package com.schoolcrm.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ExpenseRequest(
        @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
        @NotBlank @Size(max = 100) String category,
        @PastOrPresent LocalDate expenseDate,
        @Size(max = 500) String description,
        @Size(max = 150) String vendor,
        @Size(max = 40) String paymentMethod,
        @Size(max = 255) String billName,
        @Size(max = 80) String billPath,
        @Size(max = 1000) String notes) {
}
