
package com.schoolcrm.hr.controller;

import com.schoolcrm.hr.entity.Salary;
import com.schoolcrm.hr.service.SalaryService;
import com.schoolcrm.hr.service.ReportEventPublisher;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/salaries")
public class SalaryController {

    private final SalaryService salaryService;
    private final ReportEventPublisher events;

    public SalaryController(SalaryService salaryService, ReportEventPublisher events) {
        this.salaryService = salaryService;
        this.events = events;
    }

    @GetMapping
    public List<Salary> getAllSalaries() {
        return salaryService.getAllSalaries();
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
        Salary saved = salaryService.createSalary(salary);
        events.publish();
        return saved;
    }

    @PutMapping("/{id}")
    public Salary updateSalary(
        @PathVariable Long id,
        @RequestBody Salary salary
    ) {
        Salary saved = salaryService.updateSalary(id, salary);
        events.publish();
        return saved;
    }

    @PatchMapping("/{id}/pay")
    public Salary markAsPaid(
        @PathVariable Long id,
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate paymentDate
    ) {
        Salary saved = salaryService.markAsPaid(id, paymentDate);
        events.publish();
        return saved;
    }

    @PatchMapping("/{id}/pending")
    public Salary markAsPending(@PathVariable Long id) {
        Salary saved = salaryService.markAsPending(id);
        events.publish();
        return saved;
    }

    @DeleteMapping("/{id}")
    public void deleteSalary(@PathVariable Long id) {
        salaryService.deleteSalary(id);
        events.publish();
    }
}
