
package com.schoolcrm.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import jakarta.persistence.UniqueConstraint;

import java.util.Locale;
import java.util.Set;

@Entity
@Table(
    name = "CRM_AUTH_USERS",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "UK_CRM_AUTH_USERS_USERNAME",
            columnNames = "USERNAME"
        )
    }
)
public class AuthUser {

    private static final Set<String> ALLOWED_ROLES =
            Set.of("ADMIN", "TEACHER", "OFFICE");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
        name = "USERNAME",
        nullable = false,
        unique = true,
        length = 254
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

    @Column(name = "ACTIVE", nullable = false)
    private boolean active = true;

    @Column(name = "FULL_NAME", length = 150)
    private String fullName;

    public AuthUser() {
    }

    @PrePersist
    @PreUpdate
    private void normalizeAndValidate() {

        if (username == null || username.isBlank()) {
            throw new IllegalStateException(
                    "Username is required"
            );
        }

        username = username.trim().toLowerCase(Locale.ROOT);

        if (username.length() > 254) {
            throw new IllegalStateException(
                    "Username exceeds maximum length"
            );
        }

        if (passwordHash == null || passwordHash.isBlank()) {
            throw new IllegalStateException(
                    "Password hash is required"
            );
        }

        if (passwordHash.length() > 255) {
            throw new IllegalStateException(
                    "Password hash exceeds maximum length"
            );
        }

        if (role == null || role.isBlank()) {
            throw new IllegalStateException(
                    "User role is required"
            );
        }

        role = role.trim().toUpperCase(Locale.ROOT);

        if (!ALLOWED_ROLES.contains(role)) {
            throw new IllegalStateException(
                    "Unsupported user role"
            );
        }

        if (fullName != null) {
            fullName = fullName.trim();

            if (fullName.isEmpty()) {
                fullName = null;
            }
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
