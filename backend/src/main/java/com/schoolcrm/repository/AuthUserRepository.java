package com.schoolcrm.repository;

import com.schoolcrm.entity.AuthUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AuthUserRepository extends JpaRepository<AuthUser, Long> {

    Optional<AuthUser> findByUsername(String username);

    Optional<AuthUser> findByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByRoleAndActiveTrue(String role);

    List<AuthUser> findAllByActiveFalse();

    List<AuthUser> findAllByRole(String role);
}
