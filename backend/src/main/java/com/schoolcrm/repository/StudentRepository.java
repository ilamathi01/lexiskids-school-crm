
package com.schoolcrm.repository;

import com.schoolcrm.entity.Student;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudentRepository
        extends JpaRepository<Student, Long> {

    // READ: Find students by parent ID
    List<Student> findByParentId(Long parentId);

    // SEARCH: Find students by name
    List<Student> findByStudentNameContainingIgnoreCase(
            String studentName);

    // FILTER: Find students by class
    List<Student> findByClassNameIgnoreCase(
            String className);

    // FILTER: Find students by status
    List<Student> findByStatusIgnoreCase(
            String status);

    // FILTER: Find students belonging to multiple classes
    List<Student> findByClassNameIn(
            List<String> classNames);
}
