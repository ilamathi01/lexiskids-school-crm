
package com.schoolcrm.repository;

import com.schoolcrm.entity.Staff;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StaffRepository
        extends JpaRepository<Staff, Long> {

    List<Staff> findByNameContainingIgnoreCase(String name);

    List<Staff> findByRoleIgnoreCase(String role);

    List<Staff> findByActive(Integer active);
}
