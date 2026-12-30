
package com.schoolcrm.finance.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "CRM_TUITION_PROGRAMS")
public class TuitionProgram {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID")
    private Long id;

    @Column(name = "PROGRAM_NAME", nullable = false, unique = true)
    private String programName;

    @Column(name = "DESCRIPTION")
    private String description;

    @Column(name = "MONTHLY_FEE", nullable = false)
    private java.math.BigDecimal monthlyFee;

    @Column(name = "ACTIVE", nullable = false)
    private Integer active = 1;

    public TuitionProgram() {
    }

    public Long getId() {
        return id;
    }

    public String getProgramName() {
        return programName;
    }

    public void setProgramName(String programName) {
        this.programName = programName;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public java.math.BigDecimal getMonthlyFee() {
        return monthlyFee;
    }

    public void setMonthlyFee(java.math.BigDecimal monthlyFee) {
        this.monthlyFee = monthlyFee;
    }

    public Integer getActive() {
        return active;
    }

    public void setActive(Integer active) {
        this.active = active;
    }
}
