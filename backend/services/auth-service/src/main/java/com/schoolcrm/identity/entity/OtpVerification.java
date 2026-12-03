
package com.schoolcrm.identity.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "CRM_OTP_VERIFICATIONS")
public class OtpVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID")
    private Long id;

    @Column(name = "EMAIL", nullable = false, unique = true, length = 254)
    private String email;

    @Column(name = "OTP_HASH", nullable = false, length = 64)
    private String otpHash;

    @Column(name = "EXPIRES_AT", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "ATTEMPTS", nullable = false)
    private int attempts = 0;

    @Column(name = "VERIFIED", nullable = false)
    private boolean verified = false;

    @Column(name = "PENDING_FULL_NAME", length = 150)
    private String pendingFullName;

    @Column(name = "PENDING_PASSWORD_HASH", length = 100)
    private String pendingPasswordHash;

    @Column(name = "PENDING_ROLE", length = 30)
    private String pendingRole;

    public OtpVerification() {
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getOtpHash() {
        return otpHash;
    }

    public void setOtpHash(String otpHash) {
        this.otpHash = otpHash;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public int getAttempts() {
        return attempts;
    }

    public void setAttempts(int attempts) {
        this.attempts = attempts;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public String getPendingFullName() {
        return pendingFullName;
    }

    public void setPendingFullName(String pendingFullName) {
        this.pendingFullName = pendingFullName;
    }

    public String getPendingPasswordHash() {
        return pendingPasswordHash;
    }

    public void setPendingPasswordHash(String pendingPasswordHash) {
        this.pendingPasswordHash = pendingPasswordHash;
    }

    public String getPendingRole() {
        return pendingRole;
    }

    public void setPendingRole(String pendingRole) {
        this.pendingRole = pendingRole;
    }
}
