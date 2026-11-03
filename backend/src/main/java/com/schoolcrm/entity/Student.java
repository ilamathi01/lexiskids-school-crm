
package com.schoolcrm.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_STUDENTS")
public class Student {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "student_seq_generator"
    )
    @SequenceGenerator(
        name = "student_seq_generator",
        sequenceName = "CRM_STUDENT_SEQ",
        allocationSize = 1
    )
    @Column(name = "ID")
    private Long id;

    @Column(name = "NAME", nullable = false)
    private String studentName;

    @Column(name = "CLASS_NAME")
    private String className;

    @Column(name = "DATE_OF_BIRTH")
    private LocalDate dateOfBirth;

    @Column(name = "JOINING_DATE")
    private LocalDate joiningDate;

    @Column(name = "STATUS", nullable = false)
    private String status;

    @Column(name = "PARENT_ID", nullable = false)
    private Long parentId;

    @Column(name = "EMERGENCY_CONTACT")
    private String emergencyContact;

    @Column(name = "EMERGENCY_CONTACT_NAME")
    private String emergencyContactName;

    @Column(name = "ACTIVITIES_JSON", columnDefinition = "TEXT")
    private String activitiesJson = "[]";

    @Column(name = "DOCUMENTS_JSON", columnDefinition = "TEXT")
    private String documentsJson = "[]";

    @Column(name = "IS_DAYCARE", nullable = false)
    private boolean daycare = false;

    public Student() {
    }

    public Long getId() {
        return id;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public LocalDate getJoiningDate() {
        return joiningDate;
    }

    public void setJoiningDate(LocalDate joiningDate) {
        this.joiningDate = joiningDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Long getParentId() {
        return parentId;
    }

    public void setParentId(Long parentId) {
        this.parentId = parentId;
    }

    public String getEmergencyContact() {
        return emergencyContact;
    }

    public void setEmergencyContact(String emergencyContact) {
        this.emergencyContact = emergencyContact;
    }

    public String getEmergencyContactName() {
        return emergencyContactName;
    }

    public void setEmergencyContactName(String emergencyContactName) {
        this.emergencyContactName = emergencyContactName;
    }

    public String getActivitiesJson() {
        return activitiesJson;
    }

    public void setActivitiesJson(String value) {
        this.activitiesJson = value;
    }

    public String getDocumentsJson() {
        return documentsJson;
    }

    public void setDocumentsJson(String value) {
        this.documentsJson = value;
    }

    public boolean isDaycare() {
        return daycare;
    }

    public void setDaycare(boolean value) {
        this.daycare = value;
    }
}
