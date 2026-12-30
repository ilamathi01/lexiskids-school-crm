
package com.schoolcrm.repository;

import com.schoolcrm.entity.Student;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface StudentRepository
        extends JpaRepository<Student, Long> {

    // Existing locking method
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Student s WHERE s.id = :id")
    Optional<Student> findByIdForUpdate(@Param("id") Long id);

    // Existing linked records check
    @Query(value = """
        SELECT EXISTS (
            SELECT 1 FROM crm_attendance WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_fee WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_fee_payments WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_fee_structures WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_student_documents WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_service_payments WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_daycare_attendance WHERE student_id = :id
            UNION ALL SELECT 1 FROM crm_fee_payment_receipts WHERE student_id = :id
        )
        """, nativeQuery = true)
    boolean hasLinkedRecords(@Param("id") Long id);

    // Existing methods
    List<Student> findByStatusIgnoreCase(String status);

    List<Student> findByClassNameIgnoreCase(String className);

    List<Student> findByParentId(Long parentId);

    boolean existsByParentId(Long parentId);

    @Query("SELECT s FROM Student s WHERE s.isDaycare = true OR s.daycare = 1")
    List<Student> findByDaycareTrue();

    @Query("""
        SELECT s FROM Student s
        WHERE LOWER(s.studentName) LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(s.className) LIKE LOWER(CONCAT('%', :keyword, '%'))
    """)
    List<Student> searchStudents(@Param("keyword") String keyword);

    // Reports: admissions within an inclusive date range.
    List<Student> findByJoiningDateBetweenOrderByJoiningDateDesc(
        LocalDate startDate, LocalDate endDate
    );

    // Dashboard: Count students by status
    long countByStatusIgnoreCase(String status);

    // Dashboard: Current month admissions
    @Query("""
        SELECT COUNT(s)
        FROM Student s
        WHERE s.joiningDate >= :startDate
          AND s.joiningDate < :endDate
    """)
    Long countAdmissions(
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );
}
