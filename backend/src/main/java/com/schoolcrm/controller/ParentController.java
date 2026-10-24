
package com.schoolcrm.controller;

import com.schoolcrm.entity.Parent;
import com.schoolcrm.service.ParentService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/parents")
public class ParentController {

    private final ParentService parentService;

    public ParentController(ParentService parentService) {
        this.parentService = parentService;
    }

    @GetMapping
    public List<Parent> getAllParents() {
        return parentService.getAllParents();
    }

    @GetMapping("/{id}")
    public Parent getParentById(@PathVariable Long id) {
        return parentService.getParentById(id);
    }

    @GetMapping("/search")
    public List<Parent> searchByName(@RequestParam String name) {
        return parentService.searchByName(name);
    }

    @GetMapping("/phone/{phone}")
    public List<Parent> searchByPhone(@PathVariable String phone) {
        return parentService.searchByPhone(phone);
    }

    @GetMapping("/whatsapp/{number}")
    public List<Parent> searchByWhatsApp(
            @PathVariable String number) {
        return parentService.searchByWhatsApp(number);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Parent createParent(@RequestBody Parent parent) {
        return parentService.createParent(parent);
    }

    @PutMapping("/{id}")
    public Parent updateParent(
            @PathVariable Long id,
            @RequestBody Parent parent) {
        return parentService.updateParent(id, parent);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteParent(@PathVariable Long id) {
        parentService.deleteParent(id);
    }
}
