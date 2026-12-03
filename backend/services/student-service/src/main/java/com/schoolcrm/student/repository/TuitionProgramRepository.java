
package com.schoolcrm.student.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.schoolcrm.student.entity.TuitionProgram;

@Repository
public interface TuitionProgramRepository
        extends JpaRepository<TuitionProgram, Long> {

    List<TuitionProgram> findByActiveOrderByProgramNameAsc(
            Integer active);
}
