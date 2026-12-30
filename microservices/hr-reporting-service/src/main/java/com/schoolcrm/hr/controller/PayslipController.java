package com.schoolcrm.hr.controller;

import java.util.List;

import com.schoolcrm.hr.service.PayslipService;
import com.schoolcrm.hr.service.PayslipService.CreateRequest;
import com.schoolcrm.hr.service.PayslipService.Payslip;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/staff/{staffId}/payslips")
public class PayslipController {
    private final PayslipService service;

    public PayslipController(PayslipService service) {
        this.service = service;
    }

    @GetMapping
    public List<Payslip> list(@PathVariable long staffId) {
        return service.list(staffId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Payslip create(Authentication authentication, @PathVariable long staffId,
                          @RequestBody CreateRequest request) {
        return service.create(staffId, authentication.getName(), request);
    }
}
