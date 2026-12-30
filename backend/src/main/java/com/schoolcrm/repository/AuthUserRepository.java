
package com.schoolcrm.repository;

import com.schoolcrm.entity.AuthUser;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AuthUserRepository
        extends JpaRepository<AuthUser, Long> {

    /**
     * Exact username lookup.
     */
    Optional<AuthUser> findByUsername(String username);

    /**
     * Case-insensitive username lookup for authentication.
     */
    Optional<AuthUser> findByUsernameIgnoreCase(String username);

    /**
     * Prevent duplicate usernames during registration.
     */
    boolean existsByUsernameIgnoreCase(String username);

    /**
     * Check whether an active administrator exists.
     */
    boolean existsByRoleAndActiveTrue(String role);

    /**
     * Check whether an active user exists with the given username.
     */
    boolean existsByUsernameIgnoreCaseAndActiveTrue(String username);
}
