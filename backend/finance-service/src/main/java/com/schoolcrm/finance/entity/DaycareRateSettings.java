package com.schoolcrm.finance.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "CRM_DAYCARE_RATE_SETTINGS")
public class DaycareRateSettings {
    @Id
    @Column(name = "ID")
    private Long id = 1L;

    @Column(name = "BILLING_METHOD", nullable = false, length = 16)
    private String method;
    @Column(name = "HOURLY_RATE", nullable = false, precision = 12, scale = 2)
    private BigDecimal hourly;
    @Column(name = "SATURDAY_RATE", nullable = false, precision = 12, scale = 2)
    private BigDecimal saturday;
    @Column(name = "HOLIDAY_RATE", nullable = false, precision = 12, scale = 2)
    private BigDecimal holiday;
    @Column(name = "SNACKS_RATE", nullable = false, precision = 12, scale = 2)
    private BigDecimal snacks;
    @Column(name = "DAILY_RATE", nullable = false, precision = 12, scale = 2)
    private BigDecimal daily;
    @Column(name = "MONTHLY_RATE", nullable = false, precision = 12, scale = 2)
    private BigDecimal monthly;
    @Column(name = "CHARGE_ABSENT", nullable = false)
    private Boolean chargeAbsent;
    @Column(name = "UPDATED_AT", nullable = false)
    private LocalDateTime updatedAt;

    public DaycareRateSettings() {}

    public Long getId() { return id; }
    public String getMethod() { return method; }
    public void setMethod(String value) { method = value; }
    public BigDecimal getHourly() { return hourly; }
    public void setHourly(BigDecimal value) { hourly = value; }
    public BigDecimal getSaturday() { return saturday; }
    public void setSaturday(BigDecimal value) { saturday = value; }
    public BigDecimal getHoliday() { return holiday; }
    public void setHoliday(BigDecimal value) { holiday = value; }
    public BigDecimal getSnacks() { return snacks; }
    public void setSnacks(BigDecimal value) { snacks = value; }
    public BigDecimal getDaily() { return daily; }
    public void setDaily(BigDecimal value) { daily = value; }
    public BigDecimal getMonthly() { return monthly; }
    public void setMonthly(BigDecimal value) { monthly = value; }
    public Boolean getChargeAbsent() { return chargeAbsent; }
    public void setChargeAbsent(Boolean value) { chargeAbsent = value; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    @PrePersist @PreUpdate public void touch() { updatedAt = LocalDateTime.now(); }
}
