
package com.schoolcrm.staff.repository;

import com.schoolcrm.staff.entity.Salary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SalaryRepository extends JpaRepository<Salary, Long> {

    List<Salary> findByStaffId(Long staffId);

    boolean existsByStaffId(Long staffId);

    @Query(value = "SELECT EXISTS (SELECT 1 FROM crm_staff_payslips WHERE staff_id = :staffId)", nativeQuery = true)
    boolean existsPayslipsByStaffId(@Param("staffId") Long staffId);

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
