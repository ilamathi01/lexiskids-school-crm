package com.schoolcrm.academic.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "CRM_ENQUIRY_FOLLOWUP_HISTORY", indexes = {
    @Index(name = "IDX_ENQ_FOLLOWUP_EVENT_DATE", columnList = "EVENT_AT"),
    @Index(name = "IDX_ENQ_FOLLOWUP_ENQUIRY", columnList = "ENQUIRY_ID")
})
public class EnquiryFollowUpHistory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ENQUIRY_ID", nullable = false)
    private Long enquiryId;

    @Column(name = "EVENT_TYPE", nullable = false, length = 24)
    private String eventType;

    @Column(name = "SCHEDULED_DATE")
    private LocalDate scheduledDate;

    @Column(name = "EVENT_AT", nullable = false)
    private LocalDateTime eventAt;

    @Column(name = "CHILD_NAME", length = 100)
    private String childName;

    @Column(name = "PARENT_NAME", length = 150)
    private String parentName;

    @Column(name = "PHONE", length = 40)
    private String phone;

    @Column(name = "STAGE", length = 60)
    private String stage;

    protected EnquiryFollowUpHistory() {}

    public EnquiryFollowUpHistory(Long enquiryId, String eventType, LocalDate scheduledDate,
            LocalDateTime eventAt, String childName, String parentName, String phone, String stage) {
        this.enquiryId = enquiryId;
        this.eventType = eventType;
        this.scheduledDate = scheduledDate;
        this.eventAt = eventAt;
        this.childName = childName;
        this.parentName = parentName;
        this.phone = phone;
        this.stage = stage;
    }

    public Long getId() { return id; }
    public Long getEnquiryId() { return enquiryId; }
    public String getEventType() { return eventType; }
    public LocalDate getScheduledDate() { return scheduledDate; }
    public LocalDateTime getEventAt() { return eventAt; }
    public String getChildName() { return childName; }
    public String getParentName() { return parentName; }
    public String getPhone() { return phone; }
    public String getStage() { return stage; }
}
