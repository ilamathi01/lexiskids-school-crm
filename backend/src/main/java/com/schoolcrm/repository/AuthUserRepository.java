package com.schoolcrm.repository;

import com.schoolcrm.entity.AuthUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AuthUserRepository extends JpaRepository<AuthUser, Long> {

    Optional<AuthUser> findByUsername(String username);

    Optional<AuthUser> findByUsernameIgnoreCase(String username);
<<<<<<< HEAD
=======

    boolean existsByUsernameIgnoreCase(String username);
<<<<<<< HEAD
>>>>>>> origin/master
=======

    boolean existsByRoleAndActiveTrue(String role);
>>>>>>> origin/fix-public-role-registration
}
