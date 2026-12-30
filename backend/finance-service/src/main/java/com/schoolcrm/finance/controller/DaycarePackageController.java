package com.schoolcrm.finance.controller;

import com.schoolcrm.finance.entity.DaycarePackage;
import com.schoolcrm.finance.service.DaycarePackageService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/daycare/packages")
public class DaycarePackageController {

    private final DaycarePackageService daycarePackageService;

    public DaycarePackageController(
            DaycarePackageService daycarePackageService) {
        this.daycarePackageService = daycarePackageService;
    }

    // READ - Active packages
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<List<DaycarePackage>> getActivePackages() {

        return ResponseEntity.ok(
                daycarePackageService.getActivePackages());
    }

    // READ - All packages
    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<DaycarePackage>> getAllPackages() {

        return ResponseEntity.ok(
                daycarePackageService.getAllPackages());
    }

    // CREATE
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<DaycarePackage> createPackage(
            @RequestBody DaycarePackage daycarePackage) {

        DaycarePackage savedPackage =
                daycarePackageService.savePackage(daycarePackage);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedPackage);
    }

    // UPDATE
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DaycarePackage> updatePackage(
            @PathVariable Long id,
            @RequestBody DaycarePackage request) {

        DaycarePackage updatedPackage =
                daycarePackageService.updatePackage(id, request);

        return ResponseEntity.ok(updatedPackage);
    }

    // DELETE - Soft delete
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deletePackage(
            @PathVariable Long id) {

        daycarePackageService.deactivatePackage(id);

        return ResponseEntity.noContent().build();
    }
}
