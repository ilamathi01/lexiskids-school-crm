
package com.schoolcrm.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_EXPENSES")
@JsonIgnoreProperties(ignoreUnknown = true)
public class Expense {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "crm_expense_gen"
    )
    @SequenceGenerator(
        name = "crm_expense_gen",
        sequenceName = "CRM_EXPENSE_SEQ",
        allocationSize = 1
    )
    @Column(name = "ID")
    @JsonProperty("id")
    private Long id;

    @Column(name = "AMOUNT", nullable = false)
    @JsonProperty("amount")
    private BigDecimal amount;

    @Column(name = "BILL_PATH")
    @JsonProperty("billName")
    @JsonAlias({"billPath", "billName"})
    private String billPath;

    @Lob
    @Column(name = "BILL_DATA")
    @JsonProperty("billData")
    private String billData;

    @Column(name = "CATEGORY", nullable = false)
    @JsonProperty("category")
    private String category;

    @Column(name = "DESCRIPTION")
    @JsonProperty("description")
    private String description;

    @Column(name = "EXPENSE_DATE", nullable = false)
    @JsonProperty("date")
    @JsonAlias({"expenseDate", "date"})
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate expenseDate;

    @Column(name = "NOTES")
    @JsonProperty("notes")
    private String notes;

    @Column(name = "PAYMENT_METHOD")
    @JsonProperty("method")
    @JsonAlias({"paymentMethod", "method"})
    private String paymentMethod;

    @Column(name = "VENDOR")
    @JsonProperty("vendor")
    private String vendor;

    public Expense() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getBillPath() { return billPath; }
    public void setBillPath(String billPath) { this.billPath = billPath; }

    public String getBillName() { return billPath; }
    public void setBillName(String billName) { this.billPath = billName; }

    public String getBillData() { return billData; }
    public void setBillData(String billData) { this.billData = billData; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) {
        this.description = description;
    }

    public LocalDate getExpenseDate() { return expenseDate; }
    public void setExpenseDate(LocalDate expenseDate) {
        this.expenseDate = expenseDate;
    }

    public LocalDate getDate() { return expenseDate; }
    public void setDate(LocalDate date) { this.expenseDate = date; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getMethod() { return paymentMethod; }
    public void setMethod(String method) { this.paymentMethod = method; }

    public String getVendor() { return vendor; }
    public void setVendor(String vendor) { this.vendor = vendor; }
}
