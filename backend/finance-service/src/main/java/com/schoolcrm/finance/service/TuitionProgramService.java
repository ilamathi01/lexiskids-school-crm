package com.schoolcrm.finance.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.schoolcrm.finance.entity.TuitionProgram;
import com.schoolcrm.finance.repository.TuitionProgramRepository;

@Service
public class TuitionProgramService {

    private final TuitionProgramRepository programRepository;

    public TuitionProgramService(
            TuitionProgramRepository programRepository) {
        this.programRepository = programRepository;
    }

    // READ - Active programs
    @Transactional(readOnly = true)
    public List<TuitionProgram> getActivePrograms() {
        return programRepository
                .findByActiveOrderByProgramNameAsc(1);
    }

    // READ - All programs
    @Transactional(readOnly = true)
    public List<TuitionProgram> getAllPrograms() {
        return programRepository.findAll();
    }

    // READ - By ID
    @Transactional(readOnly = true)
    public TuitionProgram getProgram(Long id) {

        validateId(id);

        return programRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Tuition program not found: " + id));
    }

    // CREATE
    @Transactional
    public TuitionProgram createProgram(TuitionProgram request) {

        validate(request);

        TuitionProgram program = new TuitionProgram();
        program.setProgramName(request.getProgramName().trim());
        program.setDescription(request.getDescription());
        program.setMonthlyFee(request.getMonthlyFee());
        program.setActive(request.getActive() == null ? 1 : (request.getActive() == 1 ? 1 : 0));

        return programRepository.save(program);
    }

    // UPDATE
    @Transactional
    public TuitionProgram updateProgram(
            Long id,
            TuitionProgram request) {

        TuitionProgram existing = getProgram(id);

        validate(request);

        existing.setProgramName(
                request.getProgramName().trim());

        existing.setDescription(request.getDescription());

        existing.setMonthlyFee(request.getMonthlyFee());

        if (request.getActive() != null) {
            existing.setActive(
                    request.getActive() == 1 ? 1 : 0);
        }

        return programRepository.save(existing);
    }

    // DELETE - Soft delete
    @Transactional
    public void deactivateProgram(Long id) {

        TuitionProgram existing = getProgram(id);

        // Preserve historical references.
        existing.setActive(0);

        programRepository.save(existing);
    }

    // VALIDATION
    private void validate(TuitionProgram request) {

        if (request == null
                || request.getProgramName() == null
                || request.getProgramName().isBlank()
                || request.getProgramName().trim().length() > 120) {

            throw new IllegalArgumentException(
                    "Program name is required and must not exceed 120 characters");
        }

        if (request.getMonthlyFee() == null
                || request.getMonthlyFee().signum() < 0
                || request.getMonthlyFee().scale() > 2) {

            throw new IllegalArgumentException(
                    "Monthly fee must be non-negative with at most two decimal places");
        }

        if (request.getDescription() != null
                && request.getDescription().length() > 1000) {

            throw new IllegalArgumentException(
                    "Description must not exceed 1000 characters");
        }
    }

    private void validateId(Long id) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    "A valid program ID is required");
        }
    }
}
