
package com.schoolcrm.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_STAFF")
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

    @Column(name = "NAME", nullable = false)
    private String name;

    @Column(name = "EMAIL")
    private String email;

    @Column(name = "PHONE")
    private String phone;

    @Column(name = "ROLE")
    private String role;

    @Column(name = "SALARY")
    private BigDecimal salary;

    @Column(name = "JOIN_DATE")
    private LocalDate joinDate;

    @Column(name = "ACTIVE", nullable = false)
    private Integer active = 1;

    public Staff() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public BigDecimal getSalary() { return salary; }
    public void setSalary(BigDecimal salary) { this.salary = salary; }

    public LocalDate getJoinDate() { return joinDate; }
    public void setJoinDate(LocalDate joinDate) {
        this.joinDate = joinDate;
    }

    public Integer getActive() { return active; }
    public void setActive(Integer active) { this.active = active; }
}
