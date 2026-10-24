
package com.schoolcrm.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "CRM_CALENDAR_EVENT")
@JsonIgnoreProperties(ignoreUnknown = true)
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
    @JsonProperty("id")
    private Long id;

    @Column(name = "TITLE", nullable = false)
    @JsonProperty("title")
    private String title;

    @Column(name = "EVENT_DATE", nullable = false)
    @JsonProperty("date")
    @JsonAlias({"eventDate", "date"})
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate eventDate;

    @Column(name = "EVENT_TIME")
    @JsonProperty("time")
    private String time;

    @Column(name = "EVENT_TYPE")
    @JsonProperty("category")
    @JsonAlias({"eventType", "category"})
    private String eventType = "Events";

    @Column(name = "DESCRIPTION")
    @JsonProperty("description")
    private String description;

    public CalendarEvent() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public LocalDate getEventDate() {
        return eventDate;
    }

    public void setEventDate(LocalDate eventDate) {
        this.eventDate = eventDate;
    }

    public LocalDate getDate() {
        return eventDate;
    }

    public void setDate(LocalDate date) {
        this.eventDate = date;
    }

    public String getTime() {
        return time;
    }

    public void setTime(String time) {
        this.time = time;
    }

    public String getEventType() {
        return eventType;
    }

    public void setEventType(String eventType) {
        this.eventType = eventType;
    }

    public String getCategory() {
        return eventType;
    }

    public void setCategory(String category) {
        this.eventType = category;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
