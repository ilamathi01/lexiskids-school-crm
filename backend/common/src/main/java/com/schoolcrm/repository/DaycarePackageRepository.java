
package com.schoolcrm.repository;

import com.schoolcrm.entity.DaycarePackage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DaycarePackageRepository
        extends JpaRepository<DaycarePackage, Long> {

    List<DaycarePackage> findByActiveOrderByPackageNameAsc(Integer active);
}
