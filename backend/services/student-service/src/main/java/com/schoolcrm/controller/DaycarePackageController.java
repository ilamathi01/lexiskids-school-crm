
package com.schoolcrm.controller;

import com.schoolcrm.student.entity.DaycarePackage;
import com.schoolcrm.service.DaycarePackageService;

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

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public List<DaycarePackage> getActivePackages() {
        return daycarePackageService.getActivePackages();
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DaycarePackage> getAllPackages() {
        return daycarePackageService.getAllPackages();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OFFICE')")
    public ResponseEntity<DaycarePackage> createPackage(
            @RequestBody DaycarePackage daycarePackage) {
        DaycarePackage savedPackage =
                daycarePackageService.savePackage(daycarePackage);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedPackage);
    }
}
