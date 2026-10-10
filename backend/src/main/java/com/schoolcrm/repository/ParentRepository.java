
package com.schoolcrm.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.schoolcrm.entity.Parent;

public interface ParentRepository
        extends JpaRepository<Parent, Long> {

}
