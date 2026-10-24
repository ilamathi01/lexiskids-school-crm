
package com.schoolcrm.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Entity
@Table(name = "CRM_STUDENTS")
@JsonIgnoreProperties(ignoreUnknown = true)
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
    @JsonProperty("name")
    @JsonAlias("studentName")
    private String studentName;

    @Column(name = "CLASS_NAME")
    @JsonProperty("className")
    private String className;

    @Column(name = "DATE_OF_BIRTH")
    @JsonProperty("dob")
    @JsonAlias("dateOfBirth")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dateOfBirth;

    @Column(name = "JOINING_DATE")
    @JsonProperty("joined")
    @JsonAlias("joiningDate")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate joiningDate;

    @Column(name = "STATUS", nullable = false)
    @JsonProperty("status")
    private String status = "Active";

    @Column(name = "PARENT_ID")
    private Long parentId;

    @Column(name = "PARENT_NAME")
    @JsonProperty("parent")
    @JsonAlias("parentName")
    private String parentName;

    @Column(name = "PHONE")
    @JsonProperty("phone")
    private String phone;

    @Column(name = "WHATSAPP")
    @JsonProperty("whatsapp")
    private String whatsapp;

    @Column(name = "EMERGENCY_CONTACT")
    @JsonProperty("emergency")
    @JsonAlias("emergencyContact")
    private String emergencyContact;

    @Column(name = "EMERGENCY_CONTACT_NAME")
    private String emergencyContactName;

    @Column(name = "DAYCARE")
    @JsonProperty("daycare")
    private Boolean daycare = false;

    @Column(name = "DOCUMENTS", length = 2000)
    private String documentsRaw;

    @Column(name = "ACTIVITIES", length = 2000)
    private String activitiesRaw;

    public Student() {
    }

    // ID

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    // Student name

    @JsonProperty("name")
    public String getStudentName() {
        return studentName;
    }

    @JsonProperty("name")
    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    @Transient
    @JsonIgnore
    public String getName() {
        return studentName;
    }

    public void setName(String name) {
        this.studentName = name;
    }

    // Class

    @JsonProperty("className")
    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    // Date of birth

    @JsonProperty("dob")
    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    @Transient
    @JsonIgnore
    public LocalDate getDob() {
        return dateOfBirth;
    }

    public void setDob(LocalDate dob) {
        this.dateOfBirth = dob;
    }

    // Joining date

    @JsonProperty("joined")
    public LocalDate getJoiningDate() {
        return joiningDate;
    }

    public void setJoiningDate(LocalDate joiningDate) {
        this.joiningDate = joiningDate;
    }

    @Transient
    @JsonIgnore
    public LocalDate getJoined() {
        return joiningDate;
    }

    public void setJoined(LocalDate joined) {
        this.joiningDate = joined;
    }

    // Status

    @JsonProperty("status")
    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    // Parent

    public Long getParentId() {
        return parentId;
    }

    public void setParentId(Long parentId) {
        this.parentId = parentId;
    }

    @JsonProperty("parent")
    public String getParentName() {
        return parentName;
    }

    public void setParentName(String parentName) {
        this.parentName = parentName;
    }

    @Transient
    @JsonIgnore
    public String getParent() {
        return parentName;
    }

    public void setParent(String parent) {
        this.parentName = parent;
    }

    // Contact details

    @JsonProperty("phone")
    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    @JsonProperty("whatsapp")
    public String getWhatsapp() {
        return whatsapp;
    }

    public void setWhatsapp(String whatsapp) {
        this.whatsapp = whatsapp;
    }

    // Emergency contact

    @JsonProperty("emergency")
    public String getEmergencyContact() {
        return emergencyContact;
    }

    public void setEmergencyContact(String emergencyContact) {
        this.emergencyContact = emergencyContact;
    }

    @Transient
    @JsonIgnore
    public String getEmergency() {
        return emergencyContact;
    }

    public void setEmergency(String emergency) {
        this.emergencyContact = emergency;
    }

    public String getEmergencyContactName() {
        return emergencyContactName;
    }

    public void setEmergencyContactName(String emergencyContactName) {
        this.emergencyContactName = emergencyContactName;
    }

    // Daycare

    @JsonProperty("daycare")
    public Boolean getDaycare() {
        return Boolean.TRUE.equals(daycare);
    }

    public void setDaycare(Boolean daycare) {
        this.daycare = daycare;
    }

    // Documents

    @JsonProperty("documents")
    public List<String> getDocuments() {
        if (documentsRaw == null || documentsRaw.trim().isEmpty()) {
            return new ArrayList<>();
        }

        return Arrays.stream(documentsRaw.split(";"))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .collect(Collectors.toList());
    }

    @JsonProperty("documents")
    public void setDocuments(List<String> documents) {
        if (documents == null || documents.isEmpty()) {
            this.documentsRaw = null;
        } else {
            this.documentsRaw = String.join(";", documents);
        }
    }

    @JsonIgnore
    public String getDocumentsRaw() {
        return documentsRaw;
    }

    public void setDocumentsRaw(String documentsRaw) {
        this.documentsRaw = documentsRaw;
    }

    // Activities

    @JsonProperty("activities")
    public List<String> getActivities() {
        if (activitiesRaw == null || activitiesRaw.trim().isEmpty()) {
            return new ArrayList<>();
        }

        return Arrays.stream(activitiesRaw.split(";"))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .collect(Collectors.toList());
    }

    @JsonProperty("activities")
    public void setActivities(List<String> activities) {
        if (activities == null || activities.isEmpty()) {
            this.activitiesRaw = null;
        } else {
            this.activitiesRaw = String.join(";", activities);
        }
    }

    @JsonIgnore
    public String getActivitiesRaw() {
        return activitiesRaw;
    }

    public void setActivitiesRaw(String activitiesRaw) {
        this.activitiesRaw = activitiesRaw;
    }
}
