
package com.schoolcrm.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.schoolcrm.student.entity.TuitionProgram;
import com.schoolcrm.student.repository.TuitionProgramRepository;

@Service
public class TuitionProgramService {

    private final TuitionProgramRepository programRepository;

    public TuitionProgramService(
            TuitionProgramRepository programRepository) {
        this.programRepository = programRepository;
    }

    @Transactional(readOnly = true)
    public List<TuitionProgram> getActivePrograms() {
        return programRepository
                .findByActiveOrderByProgramNameAsc(1);
    }
}
