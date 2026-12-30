
package com.schoolcrm.academic.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "crm_students")
public class Student {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "student_seq_generator"
    )
    @SequenceGenerator(
        name = "student_seq_generator",
        sequenceName = "crm_student_seq",
        allocationSize = 1
    )
    @Column(name = "id")
    private Long id;

    @Column(name = "name")
    private String studentName;

    @Column(name = "class_name")
    private String className;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(name = "joining_date")
    private LocalDate joiningDate;

    @Column(name = "gender")
    private String gender;

    @Column(name = "admission_number")
    private String admissionNumber;

    @Column(name = "guardian_relationship")
    private String guardianRelationship;

    @Column(name = "notes", columnDefinition = "text")
    private String notes;

    @Column(name = "status")
    private String status;

    @Column(name = "parent_id")
    private Long parentId;

    @Column(name = "parent_name")
    private String parentName;

    @Column(name = "phone")
    private String phone;

    @Column(name = "whatsapp")
    private String whatsapp;

    @Column(name = "emergency_contact")
    private String emergencyContact;

    @Column(name = "emergency_contact_name")
    private String emergencyContactName;

    @Column(name = "activities")
    private String activities;

    @Column(name = "documents")
    private String documents;

    @Column(name = "daycare")
    private Short daycare;

    @Column(name = "activities_json")
    private String activitiesJson;

    @Column(name = "documents_json")
    private String documentsJson;

    @Column(name = "is_daycare")
    private Boolean isDaycare;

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

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public String getAdmissionNumber() { return admissionNumber; }
    public void setAdmissionNumber(String admissionNumber) { this.admissionNumber = admissionNumber; }
    public String getGuardianRelationship() { return guardianRelationship; }
    public void setGuardianRelationship(String guardianRelationship) { this.guardianRelationship = guardianRelationship; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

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

    public String getParentName() {
        return parentName;
    }

    public void setParentName(String parentName) {
        this.parentName = parentName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getWhatsapp() {
        return whatsapp;
    }

    public void setWhatsapp(String whatsapp) {
        this.whatsapp = whatsapp;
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

    public String getActivities() {
        return activities;
    }

    public void setActivities(String activities) {
        this.activities = activities;
    }

    public String getDocuments() {
        return documents;
    }

    public void setDocuments(String documents) {
        this.documents = documents;
    }

    public Short getDaycare() {
        return daycare;
    }

    public void setDaycare(Short daycare) {
        this.daycare = daycare;
    }

    public String getActivitiesJson() {
        return activitiesJson;
    }

    public void setActivitiesJson(String activitiesJson) {
        this.activitiesJson = activitiesJson;
    }

    public String getDocumentsJson() {
        return documentsJson;
    }

    public void setDocumentsJson(String documentsJson) {
        this.documentsJson = documentsJson;
    }

    public Boolean getIsDaycare() {
        return isDaycare;
    }

    public void setIsDaycare(Boolean isDaycare) {
        this.isDaycare = isDaycare;
    }
}
