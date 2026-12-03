
package com.schoolcrm.controller;

import com.schoolcrm.staff.entity.Salary;
import com.schoolcrm.service.SalaryService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/salaries")
public class SalaryController {

    private final SalaryService salaryService;

    public SalaryController(SalaryService salaryService) {
        this.salaryService = salaryService;
    }

    @GetMapping
    public List<Salary> getAllSalaries() {
        return salaryService.getAllSalaries();
    }

    @GetMapping("/report")
    public java.util.Map<String, Object> report(
        @RequestParam Integer year,
        @RequestParam Integer month
    ) {
        return salaryService.report(year, month);
    }

    @GetMapping("/{id}")
    public Salary getSalaryById(@PathVariable Long id) {
        return salaryService.getSalaryById(id);
    }

    @GetMapping("/staff/{staffId}")
    public List<Salary> getSalariesByStaff(
        @PathVariable Long staffId
    ) {
        return salaryService.getSalariesByStaff(staffId);
    }

    @GetMapping("/year/{year}")
    public List<Salary> getSalariesByYear(
        @PathVariable Integer year
    ) {
        return salaryService.getSalariesByYear(year);
    }

    @GetMapping("/month/{month}")
    public List<Salary> getSalariesByMonth(
        @PathVariable String month
    ) {
        return salaryService.getSalariesByMonth(month);
    }

    @GetMapping("/status/{status}")
    public List<Salary> getSalariesByStatus(
        @PathVariable String status
    ) {
        return salaryService.getSalariesByStatus(status);
    }

    @PostMapping
    public Salary createSalary(@RequestBody Salary salary) {
        return salaryService.createSalary(salary);
    }

    @PutMapping("/{id}")
    public Salary updateSalary(
        @PathVariable Long id,
        @RequestBody Salary salary
    ) {
        return salaryService.updateSalary(id, salary);
    }

    @PatchMapping("/{id}/pay")
    public Salary markAsPaid(
        @PathVariable Long id,
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate paymentDate
    ) {
        return salaryService.markAsPaid(id, paymentDate);
    }

    @PatchMapping("/{id}/pending")
    public Salary markAsPending(@PathVariable Long id) {
        return salaryService.markAsPending(id);
    }

    @DeleteMapping("/{id}")
    public void deleteSalary(@PathVariable Long id) {
        salaryService.deleteSalary(id);
    }
}
