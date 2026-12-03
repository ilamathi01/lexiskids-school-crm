
package com.schoolcrm.finance.repository;

import com.schoolcrm.finance.entity.FeeStructure;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeeStructureRepository extends JpaRepository<FeeStructure, Long> {
    boolean existsByStudentId(Long studentId);
}
