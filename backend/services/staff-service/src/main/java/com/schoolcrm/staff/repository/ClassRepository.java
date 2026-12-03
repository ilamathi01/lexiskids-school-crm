
package com.schoolcrm.staff.repository;

import com.schoolcrm.staff.entity.SchoolClass;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClassRepository
        extends JpaRepository<SchoolClass, Long> {

    List<SchoolClass> findByIdInAndActive(
            List<Long> ids, Integer active);
}
