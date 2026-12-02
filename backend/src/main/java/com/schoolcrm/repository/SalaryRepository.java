
package com.schoolcrm.repository;

import com.schoolcrm.entity.Salary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SalaryRepository extends JpaRepository<Salary, Long> {

    List<Salary> findByStaffId(Long staffId);

    boolean existsByStaffId(Long staffId);

    List<Salary> findByYear(Integer year);

    List<Salary> findByMonthIgnoreCase(String month);

    List<Salary> findByPaymentStatusIgnoreCase(String paymentStatus);

    List<Salary> findByYearAndMonth(Integer year, String month);

    Optional<Salary> findByStaffIdAndMonthIgnoreCaseAndYear(
        Long staffId,
        String month,
        Integer year
    );
}
