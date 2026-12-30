
package com.schoolcrm.repository;

import java.util.Optional;

import com.schoolcrm.entity.AuthUser;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AuthUserRepository extends JpaRepository<AuthUser, Long> {

    Optional<AuthUser> findByUsername(String username);

    Optional<AuthUser> findByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCaseAndActiveTrue(String username);

    boolean existsByRoleAndActiveTrue(String role);

    long countByRoleAndActiveTrue(String role);
}
