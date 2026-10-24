
package com.schoolcrm.repository;

import com.schoolcrm.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StudentRepository extends JpaRepository<Student, Long> {

    // Find students belonging to a specific parent
    List<Student> findByParentId(Long parentId);

    // Search students by name, ignoring case
    List<Student> findByStudentNameContainingIgnoreCase(String studentName);

    // Find students by class, ignoring case
    List<Student> findByClassNameIgnoreCase(String className);

    // Find students by status, ignoring case
    List<Student> findByStatusIgnoreCase(String status);

    // Find students belonging to multiple classes
    List<Student> findByClassNameIn(List<String> classNames);
}
