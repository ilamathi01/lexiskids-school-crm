
package com.schoolcrm.repository;

import com.schoolcrm.entity.FeeStructure;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FeeStructureRepository
        extends JpaRepository<FeeStructure, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT fs
        FROM FeeStructure fs
        WHERE fs.id = :id
    """)
    Optional<FeeStructure> findByIdForUpdate(
            @Param("id") Long id
    );
}
