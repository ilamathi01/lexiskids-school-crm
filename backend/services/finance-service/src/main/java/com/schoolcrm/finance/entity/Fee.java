
package com.schoolcrm.finance.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_FEE")
public class Fee {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "fee_seq")
    @SequenceGenerator(
        name = "fee_seq",
        sequenceName = "CRM_FEE_SEQ",
        allocationSize = 1
    )
    @Column(name = "ID")
    private Long id;

    @Column(name = "ACTIVITY")
    private String activity;

    @Column(name = "DISCOUNT")
    private BigDecimal discount;

    @Column(name = "DUE_DATE")
    private LocalDate dueDate;

    @Column(name = "FEE_TYPE", nullable = false)
    private String feeType;

    @Column(name = "PAID_AMOUNT")
    private BigDecimal paidAmount;

    @Column(name = "STATUS")
    private String status;

    @Column(name = "TERM_OR_MONTH")
    private String termOrMonth;

    @Column(name = "TOTAL_AMOUNT", nullable = false)
    private BigDecimal totalAmount;

    @Column(name = "STUDENT_ID", nullable = false)
    private Long studentId;

    public Fee() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getActivity() { return activity; }
    public void setActivity(String activity) { this.activity = activity; }

    public BigDecimal getDiscount() { return discount; }
    public void setDiscount(BigDecimal discount) { this.discount = discount; }

    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }

    public String getFeeType() { return feeType; }
    public void setFeeType(String feeType) { this.feeType = feeType; }

    public BigDecimal getPaidAmount() { return paidAmount; }
    public void setPaidAmount(BigDecimal paidAmount) { this.paidAmount = paidAmount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getTermOrMonth() { return termOrMonth; }
    public void setTermOrMonth(String termOrMonth) { this.termOrMonth = termOrMonth; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
}
