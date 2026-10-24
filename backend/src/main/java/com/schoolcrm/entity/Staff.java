
package com.schoolcrm.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "CRM_STAFF")
@JsonIgnoreProperties(ignoreUnknown = true)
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
    @JsonProperty("id")
    private Long id;

    @Column(name = "NAME", nullable = false)
    @JsonProperty("name")
    private String name;

    @Column(name = "EMAIL")
    @JsonProperty("email")
    private String email;

    @Column(name = "PHONE")
    @JsonProperty("phone")
    private String phone;

    @Column(name = "ROLE")
    @JsonProperty("role")
    private String role;

    @Column(name = "SALARY")
    @JsonProperty("basic")
    @JsonAlias({"salary", "basic"})
    private BigDecimal salary = BigDecimal.ZERO;

    @Column(name = "JOIN_DATE")
    @JsonProperty("joined")
    @JsonAlias({"joinDate", "joined"})
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate joinDate;

    @Column(name = "ACTIVE", nullable = false)
    private Integer active = 1;

    @Transient
    @JsonProperty("present")
    private Integer present = 0;

    @Transient
    @JsonProperty("absent")
    private Integer absent = 0;

    @Transient
    @JsonProperty("leave")
    private Integer leave = 0;

    @Transient
    @JsonProperty("late")
    private Integer late = 0;

    @Transient
    @JsonProperty("advance")
    private BigDecimal advance = BigDecimal.ZERO;

    @Transient
    @JsonProperty("bonus")
    private BigDecimal bonus = BigDecimal.ZERO;

    @Transient
    @JsonProperty("paid")
    private Boolean paid = false;

    @Transient
    @JsonProperty("leaves")
    private List<Map<String, Object>> leaves = new ArrayList<>();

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

    public BigDecimal getBasic() { return salary; }
    public void setBasic(BigDecimal basic) { this.salary = basic; }

    public LocalDate getJoinDate() { return joinDate; }
    public void setJoinDate(LocalDate joinDate) { this.joinDate = joinDate; }

    public LocalDate getJoined() { return joinDate; }
    public void setJoined(LocalDate joined) { this.joinDate = joined; }

    public Integer getActive() { return active; }
    public void setActive(Integer active) { this.active = active; }

    @JsonProperty("status")
    public String getStatus() {
        return (active != null && active == 1) ? "Active" : "Inactive";
    }

    @JsonProperty("status")
    public void setStatus(String status) {
        this.active = "Active".equalsIgnoreCase(status) ? 1 : 0;
    }

    public Integer getPresent() { return present; }
    public void setPresent(Integer present) { this.present = present; }

    public Integer getAbsent() { return absent; }
    public void setAbsent(Integer absent) { this.absent = absent; }

    public Integer getLeave() { return leave; }
    public void setLeave(Integer leave) { this.leave = leave; }

    public Integer getLate() { return late; }
    public void setLate(Integer late) { this.late = late; }

    public BigDecimal getAdvance() { return advance; }
    public void setAdvance(BigDecimal advance) { this.advance = advance; }

    public BigDecimal getBonus() { return bonus; }
    public void setBonus(BigDecimal bonus) { this.bonus = bonus; }

    public Boolean getPaid() { return paid; }
    public void setPaid(Boolean paid) { this.paid = paid; }

    public List<Map<String, Object>> getLeaves() { return leaves; }
    public void setLeaves(List<Map<String, Object>> leaves) { this.leaves = leaves; }
}
