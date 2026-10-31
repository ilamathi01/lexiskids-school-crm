
package com.schoolcrm.controller;

import com.schoolcrm.entity.Parent;
import com.schoolcrm.service.ParentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/parents")
@CrossOrigin(origins = {
    "http://localhost:8081",
    "http://localhost:5173"
})
public class ParentController {

    private final ParentService parentService;

    public ParentController(ParentService parentService) {
        this.parentService = parentService;
    }

    // READ: Get all parents
    @GetMapping
    public ResponseEntity<List<Parent>> getAllParents() {
        return ResponseEntity.ok(
                parentService.getAllParents()
        );
    }

    // READ: Get parent by ID
    @GetMapping("/{id}")
    public ResponseEntity<Parent> getParentById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                parentService.getParentById(id)
        );
    }

    // SEARCH: Search parents by name
    @GetMapping("/search")
    public ResponseEntity<List<Parent>> searchByName(
            @RequestParam String name) {

        return ResponseEntity.ok(
                parentService.searchByName(name.trim())
        );
    }

    // SEARCH: Search parents by phone
    @GetMapping("/phone/{phone}")
    public ResponseEntity<List<Parent>> searchByPhone(
            @PathVariable String phone) {

        return ResponseEntity.ok(
                parentService.searchByPhone(phone)
        );
    }

    // SEARCH: Search parents by WhatsApp number
    @GetMapping("/whatsapp/{number}")
    public ResponseEntity<List<Parent>> searchByWhatsApp(
            @PathVariable String number) {

        return ResponseEntity.ok(
                parentService.searchByWhatsApp(number)
        );
    }

    // CREATE: Add parent
    @PostMapping
    public ResponseEntity<Parent> createParent(
            @Valid @RequestBody Parent parent) {

        Parent savedParent = parentService.createParent(parent);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedParent);
    }

    // UPDATE: Update parent by ID
    @PutMapping("/{id}")
    public ResponseEntity<Parent> updateParent(
            @PathVariable Long id,
            @Valid @RequestBody Parent parent) {

        Parent updatedParent =
                parentService.updateParent(id, parent);

        return ResponseEntity.ok(updatedParent);
    }

    // DELETE: Delete parent by ID
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteParent(
            @PathVariable Long id) {

        parentService.deleteParent(id);

        return ResponseEntity.noContent().build();
    }
}
