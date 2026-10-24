
package com.schoolcrm.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.schoolcrm.entity.AuthUser;

@Repository
public interface AuthUserRepository extends JpaRepository<AuthUser, Long> {

    Optional<AuthUser> findByUsername(String username);

    Optional<AuthUser> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<AuthUser> findByRoleIgnoreCase(String role);

    List<AuthUser> findByRequestedRoleIgnoreCaseAndRoleIgnoreCase(
            String requestedRole,
            String role
    );
}
