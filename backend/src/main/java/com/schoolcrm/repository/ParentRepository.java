
package com.schoolcrm.repository;

import com.schoolcrm.entity.Parent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParentRepository extends JpaRepository<Parent, Long> {

    List<Parent> findByNameContainingIgnoreCase(String name);

    List<Parent> findByPhone(String phone);

    List<Parent> findByWhatsappNumber(String whatsappNumber);
}
