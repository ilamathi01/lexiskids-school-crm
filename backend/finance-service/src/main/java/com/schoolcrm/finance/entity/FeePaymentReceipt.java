package com.schoolcrm.finance.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "CRM_FEE_PAYMENT_RECEIPTS", uniqueConstraints = {
    @UniqueConstraint(name = "UK_FEE_RECEIPT_NUMBER", columnNames = "RECEIPT_NUMBER")
}, indexes = {
    @Index(name = "IDX_FEE_RECEIPT_FEE_DATE", columnList = "FEE_ID,PAYMENT_DATE"),
    @Index(name = "IDX_FEE_RECEIPT_STUDENT", columnList = "STUDENT_ID")
})
public class FeePaymentReceipt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID")
    private Long id;

    @Column(name = "FEE_ID", nullable = false)
    private Long feeId;

    @Column(name = "STUDENT_ID", nullable = false)
    private Long studentId;

    @Column(name = "AMOUNT", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "PAYMENT_DATE", nullable = false)
    private LocalDateTime paymentDate;

    @Column(name = "PAYMENT_METHOD", nullable = false, length = 40)
    private String paymentMethod;

    @Column(name = "RECEIPT_NUMBER", nullable = false, length = 80)
    private String receiptNumber;

    @Column(name = "NOTES", length = 300)
    private String notes;

    protected FeePaymentReceipt() {}

    public FeePaymentReceipt(Long feeId, Long studentId, BigDecimal amount,
            LocalDateTime paymentDate, String paymentMethod, String receiptNumber, String notes) {
        this.feeId = feeId;
        this.studentId = studentId;
        this.amount = amount;
        this.paymentDate = paymentDate;
        this.paymentMethod = paymentMethod;
        this.receiptNumber = receiptNumber;
        this.notes = notes;
    }

    public Long getId() { return id; }
    public Long getFeeId() { return feeId; }
    public Long getStudentId() { return studentId; }
    public BigDecimal getAmount() { return amount; }
    public LocalDateTime getPaymentDate() { return paymentDate; }
    public String getPaymentMethod() { return paymentMethod; }
    public String getReceiptNumber() { return receiptNumber; }
    public String getNotes() { return notes; }
}
