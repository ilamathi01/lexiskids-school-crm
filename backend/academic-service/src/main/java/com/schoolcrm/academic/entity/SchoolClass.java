
package com.schoolcrm.academic.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "CRM_CLASSES")
public class SchoolClass {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID")
    private Long id;

    @Column(name = "CLASS_NAME", nullable = false, length = 50)
    private String className;

    @Column(name = "SECTION", length = 20)
    private String section;

    @Column(name = "ACTIVE", nullable = false)
    private Integer active = 1;

    public SchoolClass() {
    }

    public Long getId() {
        return id;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getSection() {
        return section;
    }

    public void setSection(String section) {
        this.section = section;
    }

    public Integer getActive() {
        return active;
    }

    public void setActive(Integer active) {
        this.active = active;
    }
}
