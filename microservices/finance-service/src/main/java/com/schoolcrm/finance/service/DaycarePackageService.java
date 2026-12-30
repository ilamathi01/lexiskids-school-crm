package com.schoolcrm.finance.service;

import com.schoolcrm.finance.entity.DaycarePackage;
import com.schoolcrm.finance.repository.DaycarePackageRepository;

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

        validate(daycarePackage);

        daycarePackage.setPackageName(
                daycarePackage.getPackageName().trim());

        if (daycarePackage.getActive() == null) {
            daycarePackage.setActive(1);
        } else {
            daycarePackage.setActive(
                    daycarePackage.getActive() == 1 ? 1 : 0);
        }

        return daycarePackageRepository.save(daycarePackage);
    }

    @Transactional
    public DaycarePackage updatePackage(
            Long id,
            DaycarePackage request) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    "A valid package ID is required");
        }

        DaycarePackage existing =
                daycarePackageRepository.findById(id)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Daycare package not found: " + id));

        validate(request);

        existing.setPackageName(
                request.getPackageName().trim());

        existing.setCategory(request.getCategory());
        existing.setStartTime(request.getStartTime());
        existing.setEndTime(request.getEndTime());
        existing.setFee(request.getFee());

        if (request.getActive() != null) {
            existing.setActive(
                    request.getActive() == 1 ? 1 : 0);
        }

        return daycarePackageRepository.save(existing);
    }

    @Transactional
    public void deactivatePackage(Long id) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    "A valid package ID is required");
        }

        DaycarePackage existing =
                daycarePackageRepository.findById(id)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Daycare package not found: " + id));

        // Soft delete: preserve historical billing references.
        existing.setActive(0);

        daycarePackageRepository.save(existing);
    }

    private void validate(DaycarePackage request) {

        if (request == null
                || request.getPackageName() == null
                || request.getPackageName().isBlank()
                || request.getPackageName().trim().length() > 120) {

            throw new IllegalArgumentException(
                    "Package name is required and must not exceed 120 characters");
        }

        if (request.getCategory() == null
                || !List.of(
                        "HOURLY",
                        "HALF_DAY",
                        "FULL_DAY")
                        .contains(request.getCategory())) {

            throw new IllegalArgumentException(
                    "Invalid daycare package category");
        }

        if (request.getFee() == null
                || request.getFee().signum() < 0
                || request.getFee().scale() > 2) {

            throw new IllegalArgumentException(
                    "Package fee must be non-negative with at most two decimal places");
        }
    }
}
