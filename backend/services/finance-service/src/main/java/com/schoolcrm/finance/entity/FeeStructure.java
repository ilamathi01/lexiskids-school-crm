
package com.schoolcrm.finance.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_FEE_STRUCTURES")
public class FeeStructure {

    @Id
    @Column(name = "ID")
    private Long id;

    @Column(name = "ACADEMIC_YEAR", nullable = false)
    private String academicYear;

    @Column(name = "AMOUNT", nullable = false)
    private BigDecimal amount;

    @Column(name = "DISCOUNT", nullable = false)
    private BigDecimal discount;

    @Column(name = "DUE_DATE")
    private LocalDate dueDate;

    @Column(name = "TERM_NUMBER", nullable = false)
    private Integer termNumber;

    @Column(name = "STUDENT_ID", nullable = false)
    private Long studentId;

    public FeeStructure() {}

    public Long getId() { return id; }
    public String getAcademicYear() { return academicYear; }
    public BigDecimal getAmount() { return amount; }
    public BigDecimal getDiscount() { return discount; }
    public LocalDate getDueDate() { return dueDate; }
    public Integer getTermNumber() { return termNumber; }
    public Long getStudentId() { return studentId; }
}
