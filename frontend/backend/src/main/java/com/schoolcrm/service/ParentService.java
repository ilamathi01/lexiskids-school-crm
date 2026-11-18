
package com.schoolcrm.service;

import com.schoolcrm.entity.Parent;
import com.schoolcrm.repository.ParentRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ParentService {

    private final ParentRepository parentRepository;

    public ParentService(ParentRepository parentRepository) {
        this.parentRepository = parentRepository;
    }

    public List<Parent> getAllParents() {
        return parentRepository.findAll();
    }

    public Parent getParentById(Long id) {
        return parentRepository.findById(id)
                .orElseThrow(() ->
                    new RuntimeException("Parent not found: " + id));
    }

    public List<Parent> searchByName(String name) {
        return parentRepository.findByNameContainingIgnoreCase(name);
    }

    public List<Parent> searchByPhone(String phone) {
        return parentRepository.findByPhone(phone);
    }

    public List<Parent> searchByWhatsApp(String number) {
        return parentRepository.findByWhatsappNumber(number);
    }

    public Parent createParent(Parent parent) {
        validate(parent);
        parent.setId(null);
        return parentRepository.save(parent);
    }

    public Parent updateParent(Long id, Parent updatedParent) {
        Parent existing = getParentById(id);
        validate(updatedParent);

        existing.setName(updatedParent.getName());
        existing.setPhone(updatedParent.getPhone());
        existing.setEmail(updatedParent.getEmail());
        existing.setAddress(updatedParent.getAddress());
        existing.setWhatsappNumber(updatedParent.getWhatsappNumber());

        return parentRepository.save(existing);
    }

    public void deleteParent(Long id) {
        parentRepository.delete(getParentById(id));
    }

    private void validate(Parent parent) {
        if (parent.getName() == null || parent.getName().isBlank()) {
            throw new IllegalArgumentException("Parent name is required");
        }
    }
}
