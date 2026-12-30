package com.schoolcrm.finance.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "CRM_SERVICE_PAYMENTS", indexes = {
    @Index(name = "IDX_SERVICE_PAYMENT_TYPE_DATE", columnList = "SERVICE_TYPE,PAYMENT_DATE"),
    @Index(name = "IDX_SERVICE_PAYMENT_STUDENT", columnList = "STUDENT_ID")
})
public class ServicePayment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "SERVICE_TYPE", nullable = false, length = 32)
    private String serviceType;

    @Column(name = "STUDENT_ID", nullable = false)
    private Long studentId;

    @Column(name = "AMOUNT", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "PAYMENT_DATE", nullable = false)
    private LocalDateTime paymentDate;

    @Column(name = "PAYMENT_METHOD", nullable = false, length = 40)
    private String paymentMethod;

    @Column(name = "RECEIPT_NUMBER", unique = true, length = 80)
    private String receiptNumber;

    @Column(name = "DESCRIPTION", length = 300)
    private String description;

    @Column(name = "SCHOOL_SHARE_PERCENT", precision = 5, scale = 2)
    private BigDecimal schoolSharePercent;

    @Column(name = "PROVIDER_SHARE_PERCENT", precision = 5, scale = 2)
    private BigDecimal providerSharePercent;

    public ServicePayment() {}

    public Long getId() { return id; }
    public String getServiceType() { return serviceType; }
    public void setServiceType(String serviceType) { this.serviceType = serviceType; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public LocalDateTime getPaymentDate() { return paymentDate; }
    public void setPaymentDate(LocalDateTime paymentDate) { this.paymentDate = paymentDate; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getReceiptNumber() { return receiptNumber; }
    public void setReceiptNumber(String receiptNumber) { this.receiptNumber = receiptNumber; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public BigDecimal getSchoolSharePercent() { return schoolSharePercent; }
    public void setSchoolSharePercent(BigDecimal value) { this.schoolSharePercent = value; }
    public BigDecimal getProviderSharePercent() { return providerSharePercent; }
    public void setProviderSharePercent(BigDecimal value) { this.providerSharePercent = value; }
}
