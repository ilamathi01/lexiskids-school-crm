
package com.schoolcrm.finance.repository;

import com.schoolcrm.finance.entity.DaycarePackage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DaycarePackageRepository
        extends JpaRepository<DaycarePackage, Long> {

    List<DaycarePackage> findByActiveOrderByPackageNameAsc(Integer active);
}
