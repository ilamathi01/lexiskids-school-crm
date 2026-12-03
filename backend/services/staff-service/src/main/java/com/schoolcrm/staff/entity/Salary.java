
package com.schoolcrm.staff.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_SALARY")
public class Salary {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "salary_seq_generator"
    )
    @SequenceGenerator(
        name = "salary_seq_generator",
        sequenceName = "CRM_SALARY_SEQ",
        allocationSize = 1
    )
    @Column(name = "ID")
    private Long id;

    @Column(name = "ADVANCE")
    private BigDecimal advance = BigDecimal.ZERO;

    @Column(name = "ATTENDANCE_DAYS")
    private Integer attendanceDays;

    @Column(name = "BASE_SALARY", nullable = false)
    private BigDecimal baseSalary;

    @Column(name = "BONUS")
    private BigDecimal bonus = BigDecimal.ZERO;

    @Column(name = "DEDUCTIONS")
    private BigDecimal deductions = BigDecimal.ZERO;

    @Column(name = "LEAVE_DAYS")
    private Integer leaveDays;

    @Column(name = "MONTH")
    private String month;

    @Column(name = "NET_SALARY")
    private BigDecimal netSalary;

    @Column(name = "PAYMENT_DATE")
    private LocalDate paymentDate;

    @Column(name = "PAYMENT_STATUS")
    private String paymentStatus = "PENDING";

    @Column(name = "YEAR")
    private Integer year;

    @Column(name = "STAFF_ID", nullable = false)
    private Long staffId;

    public Salary() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public BigDecimal getAdvance() { return advance; }
    public void setAdvance(BigDecimal advance) { this.advance = advance; }

    public Integer getAttendanceDays() { return attendanceDays; }
    public void setAttendanceDays(Integer attendanceDays) {
        this.attendanceDays = attendanceDays;
    }

    public BigDecimal getBaseSalary() { return baseSalary; }
    public void setBaseSalary(BigDecimal baseSalary) {
        this.baseSalary = baseSalary;
    }

    public BigDecimal getBonus() { return bonus; }
    public void setBonus(BigDecimal bonus) { this.bonus = bonus; }

    public BigDecimal getDeductions() { return deductions; }
    public void setDeductions(BigDecimal deductions) {
        this.deductions = deductions;
    }

    public Integer getLeaveDays() { return leaveDays; }
    public void setLeaveDays(Integer leaveDays) { this.leaveDays = leaveDays; }

    public String getMonth() { return month; }
    public void setMonth(String month) { this.month = month; }

    public BigDecimal getNetSalary() { return netSalary; }
    public void setNetSalary(BigDecimal netSalary) {
        this.netSalary = netSalary;
    }

    public LocalDate getPaymentDate() { return paymentDate; }
    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = paymentDate;
    }

    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public Integer getYear() { return year; }
    public void setYear(Integer year) { this.year = year; }

    public Long getStaffId() { return staffId; }
    public void setStaffId(Long staffId) { this.staffId = staffId; }
}
