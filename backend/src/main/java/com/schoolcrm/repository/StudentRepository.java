
package com.schoolcrm.repository;

import com.schoolcrm.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {

    List<Student> findByStatusIgnoreCase(String status);

    List<Student> findByClassNameIgnoreCase(String className);

    List<Student> findByParentId(Long parentId);

    boolean existsByParentId(Long parentId);

    List<Student> findByDaycareTrue();

    @Query("""
        SELECT s FROM Student s
        WHERE LOWER(s.studentName) LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(s.className) LIKE LOWER(CONCAT('%', :keyword, '%'))
    """)
    List<Student> searchStudents(@Param("keyword") String keyword);
}
