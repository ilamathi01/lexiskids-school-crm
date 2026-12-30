package com.schoolcrm.academic.service;

import com.schoolcrm.academic.entity.Parent;
import com.schoolcrm.academic.repository.ParentRepository;
import com.schoolcrm.academic.repository.StudentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class ParentService {

    private final ParentRepository parentRepository;
    private final StudentRepository studentRepository;

    public ParentService(ParentRepository parentRepository, StudentRepository studentRepository) {
        this.parentRepository = parentRepository;
        this.studentRepository = studentRepository;
    }

    @Transactional(readOnly = true)
    public List<Parent> getAllParents() {
        return parentRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Parent getParentById(Long id) {
        return findParent(id);
    }

    @Transactional(readOnly = true)
    public List<Parent> searchByName(String name) {
        return parentRepository.findByNameContainingIgnoreCase(name == null ? "" : name.trim());
    }

    @Transactional(readOnly = true)
    public List<Parent> searchByPhone(String phone) {
        return parentRepository.findByPhone(phone == null ? "" : phone.trim());
    }

    @Transactional(readOnly = true)
    public List<Parent> searchByWhatsApp(String number) {
        return parentRepository.findByWhatsappNumber(number == null ? "" : number.trim());
    }

    public Parent createParent(Parent parent) {
        validate(parent);
        parent.setId(null);
        normalize(parent);
        return parentRepository.save(parent);
    }

    public Parent updateParent(Long id, Parent updatedParent) {
        validate(updatedParent);
        Parent existing = findParent(id);
        normalize(updatedParent);
        existing.setName(updatedParent.getName());
        existing.setPhone(updatedParent.getPhone());
        existing.setEmail(updatedParent.getEmail());
        existing.setAddress(updatedParent.getAddress());
        existing.setWhatsappNumber(updatedParent.getWhatsappNumber());
        return parentRepository.save(existing);
    }

    public void deleteParent(Long id) {
        Parent parent = findParent(id);
        if (studentRepository.existsByParentId(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This parent is linked to one or more students. Reassign or remove those students before deleting the parent."
            );
        }
        parentRepository.delete(parent);
    }

    private Parent findParent(Long id) {
        return parentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Parent not found: " + id));
    }

    private void validate(Parent parent) {
        if (parent == null || parent.getName() == null || parent.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Parent name is required");
        }
        if (parent.getName().trim().length() > 150) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Parent name cannot exceed 150 characters");
        }
    }

    private void normalize(Parent parent) {
        parent.setName(parent.getName().trim());
        parent.setPhone(trimToNull(parent.getPhone()));
        parent.setEmail(trimToNull(parent.getEmail()));
        parent.setAddress(trimToNull(parent.getAddress()));
        parent.setWhatsappNumber(trimToNull(parent.getWhatsappNumber()));
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }
}
