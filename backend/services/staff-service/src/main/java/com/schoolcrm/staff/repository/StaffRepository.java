
package com.schoolcrm.staff.repository;

import com.schoolcrm.staff.entity.Staff;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StaffRepository
        extends JpaRepository<Staff, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Staff s WHERE s.id = :id")
    Optional<Staff> findByIdForUpdate(@Param("id") Long id);

    @Query(value = "SELECT EXISTS (SELECT 1 FROM crm_staff_attendance WHERE staff_id = :id)", nativeQuery = true)
    boolean hasAttendance(@Param("id") Long id);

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
