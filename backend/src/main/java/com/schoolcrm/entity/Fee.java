
package com.schoolcrm.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_FEE")
@JsonIgnoreProperties(ignoreUnknown = true)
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

    @Column(name = "STUDENT_ID", nullable = false)
    @JsonProperty("studentId")
    private Long studentId;

    @Column(name = "STUDENT_NAME")
    @JsonProperty("studentName")
    private String studentName;

    @Column(name = "CLASS_NAME")
    @JsonProperty("className")
    private String className;

    @Column(name = "FEE_TYPE", nullable = false)
    @JsonProperty("feeType")
    private String feeType = "School";

    @Column(name = "TERM_OR_MONTH")
    @JsonProperty("term")
    @JsonAlias({"termOrMonth", "term"})
    private String termOrMonth;

    @Column(name = "ACTIVITY")
    @JsonProperty("activity")
    private String activity;

    @Column(name = "TOTAL_AMOUNT", nullable = false)
    @JsonProperty("total")
    @JsonAlias({"totalAmount", "total"})
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Column(name = "PAID_AMOUNT")
    @JsonProperty("paid")
    @JsonAlias({"paidAmount", "paid"})
    private BigDecimal paidAmount = BigDecimal.ZERO;

    @Column(name = "DISCOUNT")
    @JsonProperty("discount")
    private BigDecimal discount = BigDecimal.ZERO;

    @Column(name = "DUE_DATE")
    @JsonProperty("dueDate")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dueDate;

    @Column(name = "STATUS")
    @JsonProperty("status")
    private String status = "Pending";

    public Fee() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }

    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }

    public String getFeeType() { return feeType; }
    public void setFeeType(String feeType) { this.feeType = feeType; }

    public String getTermOrMonth() { return termOrMonth; }
    public void setTermOrMonth(String termOrMonth) { this.termOrMonth = termOrMonth; }

    public String getTerm() { return termOrMonth; }
    public void setTerm(String term) { this.termOrMonth = term; }

    public String getActivity() { return activity; }
    public void setActivity(String activity) { this.activity = activity; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public BigDecimal getTotal() { return totalAmount; }
    public void setTotal(BigDecimal total) { this.totalAmount = total; }

    public BigDecimal getPaidAmount() { return paidAmount; }
    public void setPaidAmount(BigDecimal paidAmount) { this.paidAmount = paidAmount; }

    public BigDecimal getPaid() { return paidAmount; }
    public void setPaid(BigDecimal paid) { this.paidAmount = paid; }

    public BigDecimal getDiscount() { return discount; }
    public void setDiscount(BigDecimal discount) { this.discount = discount; }

    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    @JsonProperty("balance")
    public BigDecimal getBalance() {
        BigDecimal tot = totalAmount == null ? BigDecimal.ZERO : totalAmount;
        BigDecimal disc = discount == null ? BigDecimal.ZERO : discount;
        BigDecimal p = paidAmount == null ? BigDecimal.ZERO : paidAmount;
        BigDecimal bal = tot.subtract(disc).subtract(p);
        return bal.compareTo(BigDecimal.ZERO) > 0 ? bal : BigDecimal.ZERO;
    }
}
