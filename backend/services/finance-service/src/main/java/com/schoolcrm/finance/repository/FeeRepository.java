
package com.schoolcrm.finance.repository;

import com.schoolcrm.finance.entity.Fee;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FeeRepository extends JpaRepository<Fee, Long> {
    List<Fee> findByStudentId(Long studentId);
    boolean existsByStudentId(Long studentId);
}
