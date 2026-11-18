
package com.schoolcrm.repository;

import com.schoolcrm.entity.Staff;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StaffRepository
        extends JpaRepository<Staff, Long> {

    List<Staff> findByNameContainingIgnoreCase(String name);

    List<Staff> findByRoleIgnoreCase(String role);

    List<Staff> findByActive(Integer active);

    Optional<Staff> findByStaffCode(String staffCode);

    boolean existsByStaffCodeIgnoreCase(String staffCode);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(
            String email, Long id
    );

    boolean existsByStaffCodeIgnoreCaseAndIdNot(
            String staffCode, Long id
    );
}
