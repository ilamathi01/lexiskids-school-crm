
package com.schoolcrm.controller;

import com.schoolcrm.entity.Staff;
import com.schoolcrm.service.StaffService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/staff")
@CrossOrigin(origins = "http://localhost:8081")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping
    public ResponseEntity<List<Staff>> getAllStaff() {
        return ResponseEntity.ok(staffService.getAllStaff());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Staff> getStaffById(
            @PathVariable Long id) {
        return ResponseEntity.ok(staffService.getStaffById(id));
    }

    @GetMapping("/search")
    public ResponseEntity<List<Staff>> searchByName(
            @RequestParam String name) {
        return ResponseEntity.ok(staffService.searchByName(name));
    }

    @GetMapping("/role/{role}")
    public ResponseEntity<List<Staff>> getByRole(
            @PathVariable String role) {
        return ResponseEntity.ok(staffService.getByRole(role));
    }

    @GetMapping("/active/{active}")
    public ResponseEntity<List<Staff>> getByActiveStatus(
            @PathVariable Integer active) {
        return ResponseEntity.ok(
                staffService.getByActiveStatus(active));
    }

    @PostMapping
    public ResponseEntity<Staff> createStaff(
            @RequestBody Staff staff) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(staffService.createStaff(staff));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Staff> updateStaff(
            @PathVariable Long id,
            @RequestBody Staff staff) {
        return ResponseEntity.ok(
                staffService.updateStaff(id, staff));
    }

    @PatchMapping("/{id}/active/{active}")
    public ResponseEntity<Staff> changeActiveStatus(
            @PathVariable Long id,
            @PathVariable Integer active) {
        return ResponseEntity.ok(
                staffService.changeActiveStatus(id, active));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStaff(
            @PathVariable Long id) {
        staffService.deleteStaff(id);
        return ResponseEntity.noContent().build();
    }
}
