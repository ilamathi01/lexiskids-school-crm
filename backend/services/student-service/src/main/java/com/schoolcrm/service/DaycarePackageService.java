
package com.schoolcrm.service;

import com.schoolcrm.student.entity.DaycarePackage;
import com.schoolcrm.student.repository.DaycarePackageRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DaycarePackageService {

    private final DaycarePackageRepository daycarePackageRepository;

    public DaycarePackageService(
            DaycarePackageRepository daycarePackageRepository) {
        this.daycarePackageRepository = daycarePackageRepository;
    }

    @Transactional(readOnly = true)
    public List<DaycarePackage> getActivePackages() {
        return daycarePackageRepository
                .findByActiveOrderByPackageNameAsc(1);
    }

    @Transactional(readOnly = true)
    public List<DaycarePackage> getAllPackages() {
        return daycarePackageRepository.findAll();
    }

    @Transactional
    public DaycarePackage savePackage(DaycarePackage daycarePackage) {
        if (daycarePackage.getPackageName() == null
                || daycarePackage.getPackageName().isBlank()) {
            throw new IllegalArgumentException(
                    "Package name is required");
        }

        if (daycarePackage.getCategory() == null
                || !List.of("HOURLY", "HALF_DAY", "FULL_DAY")
                        .contains(daycarePackage.getCategory())) {
            throw new IllegalArgumentException(
                    "Invalid daycare package category");
        }

        if (daycarePackage.getFee() != null
                && daycarePackage.getFee().signum() < 0) {
            throw new IllegalArgumentException(
                    "Package fee cannot be negative");
        }

        if (daycarePackage.getActive() == null) {
            daycarePackage.setActive(1);
        }

        return daycarePackageRepository.save(daycarePackage);
    }
}
