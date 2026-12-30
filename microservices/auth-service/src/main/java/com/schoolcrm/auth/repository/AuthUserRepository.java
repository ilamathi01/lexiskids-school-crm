
package com.schoolcrm.auth.repository;

import java.util.Optional;

import com.schoolcrm.auth.entity.AuthUser;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AuthUserRepository
        extends JpaRepository<AuthUser, Long> {

    // Find user by exact username.
    Optional<AuthUser> findByUsername(String username);

    // Case-insensitive username lookup for authentication.
    Optional<AuthUser> findByUsernameIgnoreCase(String username);

    // Check whether username already exists.
    boolean existsByUsernameIgnoreCase(String username);

    // Check whether an active account exists for username.
    boolean existsByUsernameIgnoreCaseAndActiveTrue(
            String username
    );

    // Check whether at least one active user exists for a role.
    boolean existsByRoleAndActiveTrue(String role);

    // Count active users by role.
    // Used for last active ADMIN protection.
    long countByRoleAndActiveTrue(String role);
}
