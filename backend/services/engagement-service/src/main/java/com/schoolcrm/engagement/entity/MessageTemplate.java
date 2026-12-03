
package com.schoolcrm.engagement.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "CRM_MESSAGE_TEMPLATES")
public class MessageTemplate {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE)
    @Column(name = "ID")
    private Long id;

    @Column(name = "TITLE", nullable = false)
    private String title;

    @Column(name = "MESSAGE_CONTENT", nullable = false, length = 4000)
    private String messageContent;

    @Column(name = "CHANNEL", nullable = false)
    private String channel;

    @Column(name = "CREATED_AT")
    private LocalDateTime createdAt;

    public MessageTemplate() {
    }

    @PrePersist
    public void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getMessageContent() { return messageContent; }
    public void setMessageContent(String messageContent) {
        this.messageContent = messageContent;
    }

    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
