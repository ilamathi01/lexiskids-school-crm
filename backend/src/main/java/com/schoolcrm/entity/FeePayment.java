
package com.schoolcrm.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "CRM_FEE_PAYMENTS")
@JsonIgnoreProperties(ignoreUnknown = true)
public class FeePayment {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "fee_payment_seq")
    @SequenceGenerator(
        name = "fee_payment_seq",
        sequenceName = "CRM_PAYMENT_SEQ",
        allocationSize = 1
    )
    @Column(name = "ID")
    private Long id;

    @Column(name = "FEE_ID")
    @JsonProperty("feeId")
    private Long feeId;

    @Column(name = "STUDENT_ID")
    @JsonProperty("studentId")
    private Long studentId;

    @Column(name = "STUDENT_NAME")
    @JsonProperty("studentName")
    private String studentName;

    @Column(name = "TERM")
    @JsonProperty("term")
    private String term;

    @Column(name = "AMOUNT", nullable = false)
    @JsonProperty("amount")
    private BigDecimal amount;

    @Column(name = "DISCOUNT")
    @JsonProperty("discount")
    private BigDecimal discount = BigDecimal.ZERO;

    @Column(name = "PAYMENT_DATE", nullable = false)
    @JsonProperty("date")
    @JsonAlias({"paymentDate", "date"})
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime paymentDate;

    @Column(name = "PAYMENT_METHOD", nullable = false)
    @JsonProperty("method")
    @JsonAlias({"paymentMethod", "method"})
    private String paymentMethod;

    @Column(name = "RECEIPT_NUMBER")
    @JsonProperty("receiptNumber")
    private String receiptNumber;

    @Column(name = "TRANSACTION_REFERENCE")
    @JsonProperty("transactionReference")
    private String transactionReference;

    @Column(name = "FEE_STRUCTURE_ID")
    @JsonProperty("feeStructureId")
    private Long feeStructureId;

    @Column(name = "NOTES")
    @JsonProperty("notes")
    private String notes;

    public FeePayment() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getFeeId() { return feeId; }
    public void setFeeId(Long feeId) { this.feeId = feeId; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public BigDecimal getDiscount() { return discount; }
    public void setDiscount(BigDecimal discount) { this.discount = discount; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public LocalDateTime getPaymentDate() { return paymentDate; }
    public void setPaymentDate(LocalDateTime paymentDate) { this.paymentDate = paymentDate; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getMethod() { return paymentMethod; }
    public void setMethod(String method) { this.paymentMethod = method; }

    public String getReceiptNumber() { return receiptNumber; }
    public void setReceiptNumber(String receiptNumber) { this.receiptNumber = receiptNumber; }

    public String getTransactionReference() { return transactionReference; }
    public void setTransactionReference(String transactionReference) { this.transactionReference = transactionReference; }

    public Long getFeeStructureId() { return feeStructureId; }
    public void setFeeStructureId(Long feeStructureId) { this.feeStructureId = feeStructureId; }

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }

    public String getTerm() { return term; }
    public void setTerm(String term) { this.term = term; }
}
