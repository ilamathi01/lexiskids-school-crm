
package com.schoolcrm.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class StudentRequest {

    @JsonProperty("name")
    @JsonAlias("studentName")
    private String studentName;

    @JsonProperty("className")
    private String className;

    @JsonProperty("dob")
    @JsonAlias("dateOfBirth")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dateOfBirth;

    @JsonProperty("joined")
    @JsonAlias("joiningDate")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate joiningDate;

    @JsonProperty("parent")
    @JsonAlias("parentName")
    private String parentName;

    @JsonProperty("phone")
    private String phone;

    @JsonProperty("whatsapp")
    private String whatsapp;

    @JsonProperty("emergency")
    @JsonAlias("emergencyContact")
    private String emergencyContact;

    @JsonProperty("status")
    private String status = "Active";

    @JsonProperty("daycare")
    private Boolean daycare = false;

    @JsonProperty("documents")
    private List<String> documents;

    @JsonProperty("activities")
    private List<String> activities;

    public StudentRequest() {
    }

    // Student name

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    @JsonIgnore
    public String getName() {
        return studentName;
    }

    public void setName(String name) {
        this.studentName = name;
    }

    // Class

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    // Date of birth

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    @JsonIgnore
    public LocalDate getDob() {
        return dateOfBirth;
    }

    public void setDob(LocalDate dob) {
        this.dateOfBirth = dob;
    }

    // Joining date

    public LocalDate getJoiningDate() {
        return joiningDate;
    }

    public void setJoiningDate(LocalDate joiningDate) {
        this.joiningDate = joiningDate;
    }

    @JsonIgnore
    public LocalDate getJoined() {
        return joiningDate;
    }

    public void setJoined(LocalDate joined) {
        this.joiningDate = joined;
    }

    // Parent

    public String getParentName() {
        return parentName;
    }

    public void setParentName(String parentName) {
        this.parentName = parentName;
    }

    @JsonIgnore
    public String getParent() {
        return parentName;
    }

    public void setParent(String parent) {
        this.parentName = parent;
    }

    // Phone

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    // WhatsApp

    public String getWhatsapp() {
        return whatsapp;
    }

    public void setWhatsapp(String whatsapp) {
        this.whatsapp = whatsapp;
    }

    // Emergency contact

    public String getEmergencyContact() {
        return emergencyContact;
    }

    public void setEmergencyContact(String emergencyContact) {
        this.emergencyContact = emergencyContact;
    }

    @JsonIgnore
    public String getEmergency() {
        return emergencyContact;
    }

    public void setEmergency(String emergency) {
        this.emergencyContact = emergency;
    }

    // Status

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    // Daycare

    public Boolean getDaycare() {
        return daycare;
    }

    public void setDaycare(Boolean daycare) {
        this.daycare = daycare;
    }

    // Documents

    public List<String> getDocuments() {
        return documents;
    }

    public void setDocuments(List<String> documents) {
        this.documents = documents;
    }

    // Activities

    public List<String> getActivities() {
        return activities;
    }

    public void setActivities(List<String> activities) {
        this.activities = activities;
    }
}
