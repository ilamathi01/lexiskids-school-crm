
package com.schoolcrm.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_SALARY")
@JsonIgnoreProperties(ignoreUnknown = true)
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
    @JsonProperty("id")
    private Long id;

    @Column(name = "STAFF_ID", nullable = false)
    @JsonProperty("staffId")
    private Long staffId;

    @Column(name = "BASE_SALARY", nullable = false)
    @JsonProperty("basic")
    @JsonAlias({"baseSalary", "basic"})
    private BigDecimal baseSalary;

    @Column(name = "ADVANCE")
    @JsonProperty("advance")
    private BigDecimal advance = BigDecimal.ZERO;

    @Column(name = "BONUS")
    @JsonProperty("bonus")
    private BigDecimal bonus = BigDecimal.ZERO;

    @Column(name = "DEDUCTIONS")
    @JsonProperty("deductions")
    private BigDecimal deductions = BigDecimal.ZERO;

    @Column(name = "NET_SALARY")
    @JsonProperty("net")
    @JsonAlias({"netSalary", "net"})
    private BigDecimal netSalary;

    @Column(name = "MONTH")
    @JsonProperty("month")
    private String month;

    @Column(name = "YEAR")
    @JsonProperty("year")
    private Integer year;

    @Column(name = "ATTENDANCE_DAYS")
    @JsonProperty("attendanceDays")
    private Integer attendanceDays;

    @Column(name = "LEAVE_DAYS")
    @JsonProperty("leaveDays")
    private Integer leaveDays;

    @Column(name = "PAYMENT_DATE")
    @JsonProperty("date")
    @JsonAlias({"paymentDate", "date"})
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate paymentDate;

    @Column(name = "PAYMENT_METHOD")
    @JsonProperty("method")
    @JsonAlias({"paymentMethod", "method"})
    private String paymentMethod;

    @Column(name = "PAYMENT_STATUS")
    @JsonProperty("status")
    @JsonAlias({"paymentStatus", "status"})
    private String paymentStatus = "PENDING";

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

    public BigDecimal getBasic() { return baseSalary; }
    public void setBasic(BigDecimal basic) { this.baseSalary = basic; }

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

    public BigDecimal getNet() { return netSalary; }
    public void setNet(BigDecimal net) { this.netSalary = net; }

    public LocalDate getPaymentDate() { return paymentDate; }
    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = paymentDate;
    }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getMethod() { return paymentMethod; }
    public void setMethod(String method) { this.paymentMethod = method; }

    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    @JsonProperty("paid")
    public Boolean isPaid() {
        return "PAID".equalsIgnoreCase(paymentStatus);
    }

    @JsonProperty("paid")
    public void setPaid(Boolean paid) {
        this.paymentStatus = (paid != null && paid) ? "PAID" : "PENDING";
    }

    public Integer getYear() { return year; }
    public void setYear(Integer year) { this.year = year; }

    public Long getStaffId() { return staffId; }
    public void setStaffId(Long staffId) { this.staffId = staffId; }
}
