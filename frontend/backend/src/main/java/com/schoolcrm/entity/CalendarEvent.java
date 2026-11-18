
package com.schoolcrm.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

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
