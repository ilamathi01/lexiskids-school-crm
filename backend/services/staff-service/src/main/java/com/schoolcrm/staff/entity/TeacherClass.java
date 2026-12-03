
package com.schoolcrm.staff.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "CRM_TEACHER_CLASSES",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "UK_TC_STAFF_CLASS",
            columnNames = {"STAFF_ID", "CLASS_ID"}
        )
    }
)
public class TeacherClass {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID")
    private Long id;

    @Column(name = "STAFF_ID", nullable = false)
    private Long staffId;

    @Column(name = "CLASS_ID", nullable = false)
    private Long classId;

    public TeacherClass() {
    }

    public Long getId() {
        return id;
    }

    public Long getStaffId() {
        return staffId;
    }

    public void setStaffId(Long staffId) {
        this.staffId = staffId;
    }

    public Long getClassId() {
        return classId;
    }

    public void setClassId(Long classId) {
        this.classId = classId;
    }
}
