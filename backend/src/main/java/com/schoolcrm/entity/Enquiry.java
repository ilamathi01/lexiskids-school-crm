
package com.schoolcrm.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_ENQUIRIES")
@JsonIgnoreProperties(ignoreUnknown = true)
public class Enquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "enquiry_seq")
    @SequenceGenerator(name = "enquiry_seq", sequenceName = "CRM_ENQUIRY_SEQ", allocationSize = 1)
    @Column(name = "ID")
    private Long id;

    @Column(name = "AREA")
    @JsonProperty("area")
    private String area;

    @Column(name = "CHILD_NAME")
    @JsonProperty("child")
    @JsonAlias({"childName", "child"})
    private String childName;

    @Column(name = "DATE_OF_BIRTH")
    @JsonProperty("dob")
    @JsonAlias({"dateOfBirth", "dob"})
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dateOfBirth;

    @Column(name = "ENQUIRY_DATE")
    @JsonProperty("enquiryDate")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate enquiryDate;

    @Column(name = "EXPECTED_JOINING_DATE")
    @JsonProperty("expectedJoining")
    @JsonAlias({"expectedJoiningDate", "expectedJoining"})
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate expectedJoiningDate;

    @Column(name = "INTERESTED_CLASS")
    @JsonProperty("interestedClass")
    private String interestedClass;

    @Column(name = "NEXT_FOLLOW_UP_DATE")
    @JsonProperty("nextFollowUp")
    @JsonAlias({"nextFollowUpDate", "nextFollowUp"})
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate nextFollowUpDate;

    @Column(name = "NOTES")
    @JsonProperty("notes")
    private String notes;

    @Column(name = "PARENT_NAME")
    @JsonProperty("parent")
    @JsonAlias({"parentName", "parent"})
    private String parentName;

    @Column(name = "PHONE")
    @JsonProperty("phone")
    private String phone;

    @Column(name = "SOURCE")
    @JsonProperty("source")
    private String source;

    @Column(name = "STAGE", nullable = false)
    @JsonProperty("stage")
    private String stage = "New Enquiry";

    @Column(name = "WHATSAPP_NUMBER")
    @JsonProperty("whatsapp")
    @JsonAlias({"whatsappNumber", "whatsapp"})
    private String whatsappNumber;

    @Column(name = "FOLLOW_UP_DONE")
    @JsonProperty("followUpDone")
    private Boolean followUpDone = false;

    @Column(name = "ADMISSION_DATE")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate admissionDate;

    @Column(name = "ADMISSION_CLASS")
    private String admissionClass;

    @Column(name = "ADMISSION_JOINING_DATE")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate admissionJoiningDate;

    @Column(name = "ADMISSION_NOTES")
    private String admissionNotes;

    public Enquiry() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }

    public String getChildName() { return childName; }
    public void setChildName(String childName) { this.childName = childName; }

    public String getChild() { return childName; }
    public void setChild(String child) { this.childName = child; }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

    public LocalDate getDob() { return dateOfBirth; }
    public void setDob(LocalDate dob) { this.dateOfBirth = dob; }

    public LocalDate getEnquiryDate() { return enquiryDate; }
    public void setEnquiryDate(LocalDate enquiryDate) { this.enquiryDate = enquiryDate; }

    public LocalDate getExpectedJoiningDate() { return expectedJoiningDate; }
    public void setExpectedJoiningDate(LocalDate expectedJoiningDate) { this.expectedJoiningDate = expectedJoiningDate; }

    public LocalDate getExpectedJoining() { return expectedJoiningDate; }
    public void setExpectedJoining(LocalDate expectedJoining) { this.expectedJoiningDate = expectedJoining; }

    public String getInterestedClass() { return interestedClass; }
    public void setInterestedClass(String interestedClass) { this.interestedClass = interestedClass; }

    public LocalDate getNextFollowUpDate() { return nextFollowUpDate; }
    public void setNextFollowUpDate(LocalDate nextFollowUpDate) { this.nextFollowUpDate = nextFollowUpDate; }

    public LocalDate getNextFollowUp() { return nextFollowUpDate; }
    public void setNextFollowUp(LocalDate nextFollowUp) { this.nextFollowUpDate = nextFollowUp; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getParentName() { return parentName; }
    public void setParentName(String parentName) { this.parentName = parentName; }

    public String getParent() { return parentName; }
    public void setParent(String parent) { this.parentName = parent; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }

    public String getStage() { return stage; }
    public void setStage(String stage) { this.stage = stage; }

    public String getWhatsappNumber() { return whatsappNumber; }
    public void setWhatsappNumber(String whatsappNumber) { this.whatsappNumber = whatsappNumber; }

    public String getWhatsapp() { return whatsappNumber; }
    public void setWhatsapp(String whatsapp) { this.whatsappNumber = whatsapp; }

    public Boolean getFollowUpDone() { return followUpDone != null && followUpDone; }
    public void setFollowUpDone(Boolean followUpDone) { this.followUpDone = followUpDone; }

    public LocalDate getAdmissionDate() { return admissionDate; }
    public void setAdmissionDate(LocalDate admissionDate) { this.admissionDate = admissionDate; }

    public String getAdmissionClass() { return admissionClass; }
    public void setAdmissionClass(String admissionClass) { this.admissionClass = admissionClass; }

    public LocalDate getAdmissionJoiningDate() { return admissionJoiningDate; }
    public void setAdmissionJoiningDate(LocalDate admissionJoiningDate) { this.admissionJoiningDate = admissionJoiningDate; }

    public String getAdmissionNotes() { return admissionNotes; }
    public void setAdmissionNotes(String admissionNotes) { this.admissionNotes = admissionNotes; }

    @JsonProperty("admission")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public AdmissionDetails getAdmission() {
        if (admissionDate == null && admissionClass == null && admissionJoiningDate == null && admissionNotes == null) {
            return null;
        }
        AdmissionDetails details = new AdmissionDetails();
        details.setDate(admissionDate);
        details.setClassName(admissionClass);
        details.setJoiningDate(admissionJoiningDate);
        details.setNotes(admissionNotes);
        return details;
    }

    @JsonProperty("admission")
    public void setAdmission(AdmissionDetails details) {
        if (details != null) {
            this.admissionDate = details.getDate();
            this.admissionClass = details.getClassName();
            this.admissionJoiningDate = details.getJoiningDate();
            this.admissionNotes = details.getNotes();
        } else {
            this.admissionDate = null;
            this.admissionClass = null;
            this.admissionJoiningDate = null;
            this.admissionNotes = null;
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class AdmissionDetails {
        @JsonFormat(pattern = "yyyy-MM-dd")
        private LocalDate date;
        private String className;
        @JsonFormat(pattern = "yyyy-MM-dd")
        private LocalDate joiningDate;
        private String notes;

        public AdmissionDetails() {}

        public LocalDate getDate() { return date; }
        public void setDate(LocalDate date) { this.date = date; }

        public String getClassName() { return className; }
        public void setClassName(String className) { this.className = className; }

        public LocalDate getJoiningDate() { return joiningDate; }
        public void setJoiningDate(LocalDate joiningDate) { this.joiningDate = joiningDate; }

        public String getNotes() { return notes; }
        public void setNotes(String notes) { this.notes = notes; }
    }
}
