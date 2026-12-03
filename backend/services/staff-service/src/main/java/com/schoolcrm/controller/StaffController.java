
package com.schoolcrm.controller;

import com.schoolcrm.staff.entity.Staff;
import com.schoolcrm.service.StaffService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/staff")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    // GET ALL
    @GetMapping
    public ResponseEntity<List<Staff>> getAllStaff() {
        return ResponseEntity.ok(
                staffService.getAllStaff());
    }

    // COUNT (used by reporting-service)
    @GetMapping("/count")
    public ResponseEntity<java.util.Map<String, Long>> count() {
        return ResponseEntity.ok(java.util.Map.of("count", staffService.count()));
    }

    // GET BY ID
    @GetMapping("/{id}")
    public ResponseEntity<Staff> getStaffById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                staffService.getStaffById(id));
    }

    // SEARCH
    @GetMapping("/search")
    public ResponseEntity<List<Staff>> searchByName(
            @RequestParam String name) {

        return ResponseEntity.ok(
                staffService.searchByName(name));
    }

    // FILTER BY ROLE
    @GetMapping("/role/{role}")
    public ResponseEntity<List<Staff>> getByRole(
            @PathVariable String role) {

        return ResponseEntity.ok(
                staffService.getByRole(role));
    }

    // FILTER BY ACTIVE
    @GetMapping("/active/{active}")
    public ResponseEntity<List<Staff>> getByActiveStatus(
            @PathVariable Integer active) {

        return ResponseEntity.ok(
                staffService.getByActiveStatus(active));
    }

    // CREATE
    @PostMapping
    public ResponseEntity<Staff> createStaff(
            @Valid @RequestBody Staff staff) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(staffService.createStaff(staff));
    }

    // UPDATE
    @PutMapping("/{id}")
    public ResponseEntity<Staff> updateStaff(
            @PathVariable Long id,
            @Valid @RequestBody Staff staff) {

        return ResponseEntity.ok(
                staffService.updateStaff(id, staff));
    }

    // CHANGE STATUS
    @PatchMapping("/{id}/active/{active}")
    public ResponseEntity<Staff> changeActiveStatus(
            @PathVariable Long id,
            @PathVariable Integer active) {

        return ResponseEntity.ok(
                staffService.changeActiveStatus(id, active));
    }

    // DELETE
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStaff(
            @PathVariable Long id) {

        staffService.deleteStaff(id);

        return ResponseEntity.noContent().build();
    }
}
