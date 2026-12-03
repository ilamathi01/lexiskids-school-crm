
package com.schoolcrm.student.repository;

import com.schoolcrm.student.entity.Student;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Student s WHERE s.id = :id")
    Optional<Student> findByIdForUpdate(@Param("id") Long id);

    @Query(value = "SELECT EXISTS (SELECT 1 FROM crm_student_documents WHERE student_id = :id)",
            nativeQuery = true)
    boolean hasDocuments(@Param("id") Long id);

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
