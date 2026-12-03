
package com.schoolcrm.engagement.entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_ENQUIRIES")
public class Enquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "enquiry_seq")
    @SequenceGenerator(name = "enquiry_seq", sequenceName = "CRM_ENQUIRY_SEQ", allocationSize = 1)
    @Column(name = "ID")
    private Long id;

    @Column(name = "AREA")
    private String area;

    @Column(name = "CHILD_NAME")
    private String childName;

    @Column(name = "DATE_OF_BIRTH")
    private LocalDate dateOfBirth;

    @Column(name = "ENQUIRY_DATE")
    private LocalDate enquiryDate;

    @Column(name = "EXPECTED_JOINING_DATE")
    private LocalDate expectedJoiningDate;

    @Column(name = "INTERESTED_CLASS")
    private String interestedClass;

    @Column(name = "NEXT_FOLLOW_UP_DATE")
    private LocalDate nextFollowUpDate;

    @Column(name = "NOTES")
    private String notes;

    @Column(name = "PARENT_NAME")
    private String parentName;

    @Column(name = "PHONE")
    private String phone;

    @Column(name = "SOURCE")
    private String source;

    @Column(name = "STAGE", nullable = false)
    private String stage;

    @Column(name = "WHATSAPP_NUMBER")
    private String whatsappNumber;

    @Column(name = "FOLLOW_UP_DONE", nullable = false)
    private boolean followUpDone = false;

    public Enquiry() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }

    @JsonProperty("child")
    public String getChildName() { return childName; }
    @JsonAlias({"child", "name"})
    public void setChildName(String childName) { this.childName = childName; }

    @JsonProperty("dob")
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    @JsonAlias("dob")
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

    public LocalDate getEnquiryDate() { return enquiryDate; }
    public void setEnquiryDate(LocalDate enquiryDate) { this.enquiryDate = enquiryDate; }

    @JsonProperty("expectedJoining")
    public LocalDate getExpectedJoiningDate() { return expectedJoiningDate; }
    @JsonAlias("expectedJoining")
    public void setExpectedJoiningDate(LocalDate expectedJoiningDate) { this.expectedJoiningDate = expectedJoiningDate; }

    public String getInterestedClass() { return interestedClass; }
    public void setInterestedClass(String interestedClass) { this.interestedClass = interestedClass; }

    @JsonProperty("nextFollowUp")
    public LocalDate getNextFollowUpDate() { return nextFollowUpDate; }
    @JsonAlias("nextFollowUp")
    public void setNextFollowUpDate(LocalDate nextFollowUpDate) { this.nextFollowUpDate = nextFollowUpDate; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    @JsonProperty("parent")
    public String getParentName() { return parentName; }
    @JsonAlias("parent")
    public void setParentName(String parentName) { this.parentName = parentName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }

    public String getStage() { return stage; }
    public void setStage(String stage) { this.stage = stage; }

    @JsonProperty("whatsapp")
    public String getWhatsappNumber() { return whatsappNumber; }
    @JsonAlias("whatsapp")
    public void setWhatsappNumber(String whatsappNumber) { this.whatsappNumber = whatsappNumber; }

    public boolean isFollowUpDone() { return followUpDone; }
    public void setFollowUpDone(boolean followUpDone) { this.followUpDone = followUpDone; }
}
