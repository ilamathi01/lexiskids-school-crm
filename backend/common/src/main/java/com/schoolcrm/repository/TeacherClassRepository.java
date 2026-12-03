
package com.schoolcrm.repository;

import com.schoolcrm.entity.TeacherClass;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TeacherClassRepository
        extends JpaRepository<TeacherClass, Long> {

    List<TeacherClass> findByStaffId(Long staffId);

    boolean existsByStaffId(Long staffId);
}
