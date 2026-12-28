package com.schoolcrm.controller;

import com.schoolcrm.dto.DaycareRateSettingsRequest;
import com.schoolcrm.entity.DaycareRateSettings;
import com.schoolcrm.service.DaycareRateSettingsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/daycare/settings")
public class DaycareRateSettingsController {
    private final DaycareRateSettingsService service;
    public DaycareRateSettingsController(DaycareRateSettingsService service) { this.service = service; }

    @GetMapping
    public DaycareRateSettings get() { return service.get(); }

    @PutMapping
    @ResponseStatus(HttpStatus.OK)
    public DaycareRateSettings save(@Valid @RequestBody DaycareRateSettingsRequest request) {
        return service.save(request);
    }
}
