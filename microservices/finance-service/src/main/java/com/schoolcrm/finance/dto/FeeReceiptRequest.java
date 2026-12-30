package com.schoolcrm.finance.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record FeeReceiptRequest(
    @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
    @NotBlank @Size(max = 40) String paymentMethod,
    LocalDateTime paymentDate,
    @NotBlank @Size(max = 80) String receiptNumber,
    @Size(max = 300) String notes
) {}
