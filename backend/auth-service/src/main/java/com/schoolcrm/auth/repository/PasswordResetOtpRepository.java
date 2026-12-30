package com.schoolcrm.auth.repository;

import com.schoolcrm.auth.entity.PasswordResetOtp;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PasswordResetOtpRepository extends JpaRepository<PasswordResetOtp, Long> {
    Optional<PasswordResetOtp> findByEmailIgnoreCase(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT otp FROM PasswordResetOtp otp WHERE LOWER(otp.email) = LOWER(:email)")
    Optional<PasswordResetOtp> findByEmailIgnoreCaseForUpdate(@Param("email") String email);

    void deleteByEmailIgnoreCase(String email);
}
