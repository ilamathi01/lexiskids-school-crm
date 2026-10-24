
package com.schoolcrm.repository;

import com.schoolcrm.entity.Fee;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FeeRepository extends JpaRepository<Fee, Long> {
    List<Fee> findByStudentId(Long studentId);
    List<Fee> findByFeeType(String feeType);
    List<Fee> findByFeeTypeIgnoreCase(String feeType);
}
