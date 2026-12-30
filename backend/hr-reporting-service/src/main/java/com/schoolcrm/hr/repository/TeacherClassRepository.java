
package com.schoolcrm.hr.repository;

import com.schoolcrm.hr.entity.TeacherClass;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TeacherClassRepository
        extends JpaRepository<TeacherClass, Long> {

    List<TeacherClass> findByStaffId(Long staffId);

    boolean existsByStaffId(Long staffId);
}
