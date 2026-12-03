
package com.schoolcrm.engagement.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "CRM_CALENDAR_EVENT")
public class CalendarEvent {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "calendar_seq_generator"
    )
    @SequenceGenerator(
        name = "calendar_seq_generator",
        sequenceName = "CRM_CALENDAR_SEQ",
        allocationSize = 1
    )
    @Column(name = "ID")
    private Long id;

    @Column(name = "DESCRIPTION")
    private String description;

    @Column(name = "EVENT_DATE", nullable = false)
    private LocalDate eventDate;

    @Column(name = "END_DATE")
    private LocalDate endDate;

    @Column(name = "EVENT_TIME")
    private LocalTime eventTime;

    @Column(name = "LOCATION")
    private String location;

    @Column(name = "EVENT_TYPE")
    private String eventType;

    @Column(name = "TITLE", nullable = false)
    private String title;

    public CalendarEvent() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public LocalDate getEventDate() {
        return eventDate;
    }

    public void setEventDate(LocalDate eventDate) {
        this.eventDate = eventDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public LocalTime getEventTime() {
        return eventTime;
    }

    public void setEventTime(LocalTime eventTime) {
        this.eventTime = eventTime;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getEventType() {
        return eventType;
    }

    public void setEventType(String eventType) {
        this.eventType = eventType;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }
}
