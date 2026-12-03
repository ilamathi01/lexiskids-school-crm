
package com.schoolcrm.finance.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_EXPENSES")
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
    private Long id;

    @Column(name = "AMOUNT", nullable = false)
    private BigDecimal amount;

    @Column(name = "BILL_PATH")
    private String billPath;

    @Column(name = "BILL_NAME")
    private String billName;

    @Column(name = "CATEGORY", nullable = false)
    private String category;

    @Column(name = "DESCRIPTION")
    private String description;

    @Column(name = "EXPENSE_DATE", nullable = false)
    private LocalDate expenseDate;

    @Column(name = "NOTES")
    private String notes;

    @Column(name = "PAYMENT_METHOD")
    private String paymentMethod;

    @Column(name = "VENDOR")
    private String vendor;

    public Expense() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getBillPath() { return billPath; }
    public void setBillPath(String billPath) { this.billPath = billPath; }
    public String getBillName() { return billName; }
    public void setBillName(String billName) { this.billName = billName; }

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

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getVendor() { return vendor; }
    public void setVendor(String vendor) { this.vendor = vendor; }
}
