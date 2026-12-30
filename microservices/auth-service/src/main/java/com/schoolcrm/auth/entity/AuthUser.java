
package com.schoolcrm.auth.entity;

import java.util.Locale;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "CRM_AUTH_USERS")
public class AuthUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
        name = "USERNAME",
        nullable = false,
        length = 100
    )
    private String username;

    @Column(
        name = "PASSWORD_HASH",
        nullable = false,
        length = 255
    )
    private String passwordHash;

    @Column(
        name = "ROLE_NAME",
        nullable = false,
        length = 30
    )
    private String role;

    @Column(
        name = "ACTIVE",
        nullable = false
    )
    private boolean active = true;

    @Column(
        name = "FULL_NAME",
        length = 150
    )
    private String fullName;

    public AuthUser() {
    }

    public AuthUser(
            String username,
            String passwordHash,
            String role,
            boolean active,
            String fullName) {

        this.username = username;
        this.passwordHash = passwordHash;
        this.role = role;
        this.active = active;
        this.fullName = fullName;
    }

    @PrePersist
    @PreUpdate
    private void normalizeFields() {

        if (username != null) {
            username = username.trim()
                    .toLowerCase(Locale.ROOT);
        }

        if (role != null) {
            role = role.trim()
                    .toUpperCase(Locale.ROOT);
        }

        if (fullName != null) {
            fullName = fullName.trim();
        }
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }
}
