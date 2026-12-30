package com.schoolcrm.finance.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;

public record DaycareRateSettingsRequest(
        @NotBlank @Pattern(regexp = "Hourly|Daily|Monthly") String method,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal hourly,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal saturday,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal holiday,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal snacks,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal daily,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal monthly,
        @NotNull Boolean chargeAbsent
) {}
