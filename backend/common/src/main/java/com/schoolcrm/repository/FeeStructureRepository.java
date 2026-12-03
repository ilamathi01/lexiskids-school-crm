
package com.schoolcrm.repository;

import com.schoolcrm.entity.FeeStructure;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeeStructureRepository extends JpaRepository<FeeStructure, Long> {
    boolean existsByStudentId(Long studentId);
}
