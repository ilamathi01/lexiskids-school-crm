
package com.schoolcrm.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(
    name = "CRM_STAFF",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "UK_STAFF_EMAIL",
            columnNames = "EMAIL"
        ),
        @UniqueConstraint(
            name = "UK_STAFF_CODE",
            columnNames = "STAFF_CODE"
        )
    }
)
public class Staff {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "crm_staff_gen"
    )
    @SequenceGenerator(
        name = "crm_staff_gen",
        sequenceName = "CRM_STAFF_SEQ",
        allocationSize = 1
    )
    @Column(name = "ID")
    private Long id;

    @NotBlank(message = "Staff code is required")
    @Column(name = "STAFF_CODE", nullable = false)
    private String staffCode;

    @NotBlank(message = "Staff name is required")
    @Size(max = 100)
    @Column(name = "NAME", nullable = false)
    private String name;

    @Email(message = "Invalid email address")
    @Column(name = "EMAIL")
    private String email;

    @NotBlank(message = "Phone is required")
    @Column(name = "PHONE", nullable = false)
    private String phone;

    @Column(name = "ROLE")
    private String role;

    @Column(name = "DESIGNATION")
    private String designation;

    @Column(name = "DEPARTMENT")
    private String department;

    @Column(name = "ADDRESS", length = 500)
    private String address;

    @Column(name = "EMERGENCY_CONTACT")
    private String emergencyContact;

    @Column(name = "DOB")
    private LocalDate dateOfBirth;

    @Column(name = "JOIN_DATE")
    private LocalDate joinDate;

    @Column(name = "EMPLOYMENT_TYPE")
    private String employmentType;

    @DecimalMin(
        value = "0.0",
        message = "Salary cannot be negative"
    )
    @Column(name = "MONTHLY_SALARY", precision = 12, scale = 2)
    private BigDecimal monthlySalary;

    @NotNull(message = "Active status is required")
    @Min(0)
    @Max(1)
    @Column(name = "ACTIVE", nullable = false)
    private Integer active = 1;

    public Staff() {
    }

    @PrePersist
    public void prePersist() {
        if (active == null) {
            active = 1;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getStaffCode() { return staffCode; }
    public void setStaffCode(String staffCode) {
        this.staffCode = staffCode;
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getDesignation() { return designation; }
    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getDepartment() { return department; }
    public void setDepartment(String department) {
        this.department = department;
    }

    public String getAddress() { return address; }
    public void setAddress(String address) {
        this.address = address;
    }

    public String getEmergencyContact() {
        return emergencyContact;
    }

    public void setEmergencyContact(String emergencyContact) {
        this.emergencyContact = emergencyContact;
    }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public LocalDate getJoinDate() { return joinDate; }
    public void setJoinDate(LocalDate joinDate) {
        this.joinDate = joinDate;
    }

    public String getEmploymentType() {
        return employmentType;
    }

    public void setEmploymentType(String employmentType) {
        this.employmentType = employmentType;
    }

    public BigDecimal getMonthlySalary() {
        return monthlySalary;
    }

    public void setMonthlySalary(BigDecimal monthlySalary) {
        this.monthlySalary = monthlySalary;
    }

    public Integer getActive() { return active; }
    public void setActive(Integer active) {
        this.active = active;
    }
}
