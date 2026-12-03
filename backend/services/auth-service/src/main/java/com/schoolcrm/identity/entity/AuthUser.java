
package com.schoolcrm.identity.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "CRM_AUTH_USERS")
public class AuthUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            name = "USERNAME",
            nullable = false,
            unique = true,
            length = 100
    )
    private String username;

    @Column(
            name = "PASSWORD_HASH",
            nullable = false,
            length = 100
    )
    private String passwordHash;

    @Column(
            name = "ROLE_NAME",
            nullable = false,
            length = 30
    )
    private String role;

    @Column(name = "ACTIVE", nullable = false)
    private boolean active = true;

    @Column(name = "FULL_NAME", length = 150)
    private String fullName;

    public AuthUser() {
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
