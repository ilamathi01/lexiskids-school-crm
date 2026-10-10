
package com.schoolcrm.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.schoolcrm.entity.Student;

public interface StudentRepository
        extends JpaRepository<Student, Long> {

}
