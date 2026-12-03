
package com.schoolcrm.student.repository;

import com.schoolcrm.student.entity.Parent;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ParentRepository
        extends JpaRepository<Parent, Long> {

    // SEARCH: Parents by name (case-insensitive)
    List<Parent> findByNameContainingIgnoreCase(
            String name);

    // SEARCH: Parents by phone number
    List<Parent> findByPhone(String phone);

    // SEARCH: Parents by WhatsApp number
    List<Parent> findByWhatsappNumber(
            String whatsappNumber);
}
