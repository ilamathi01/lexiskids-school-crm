package com.schoolcrm.finance.service;

import com.schoolcrm.finance.dto.DaycareRateSettingsRequest;
import com.schoolcrm.finance.entity.DaycareRateSettings;
import com.schoolcrm.finance.repository.DaycareRateSettingsRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DaycareRateSettingsService {
    private static final long SETTINGS_ID = 1L;
    private final DaycareRateSettingsRepository repository;

    public DaycareRateSettingsService(DaycareRateSettingsRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public DaycareRateSettings get() {
        return repository.findById(SETTINGS_ID)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Daycare rates are not configured."));
    }

    @Transactional
    public DaycareRateSettings save(DaycareRateSettingsRequest request) {
        if ("Hourly".equals(request.method()) && request.hourly().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hourly daycare rate must be greater than zero.");
        }
        if ("Daily".equals(request.method()) && request.daily().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Daily daycare rate must be greater than zero.");
        }
        if ("Monthly".equals(request.method()) && request.monthly().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Monthly daycare rate must be greater than zero.");
        }
        DaycareRateSettings settings = repository.findById(SETTINGS_ID).orElseGet(DaycareRateSettings::new);
        settings.setMethod(request.method());
        settings.setHourly(request.hourly());
        settings.setSaturday(request.saturday());
        settings.setHoliday(request.holiday());
        settings.setSnacks(request.snacks());
        settings.setDaily(request.daily());
        settings.setMonthly(request.monthly());
        settings.setChargeAbsent(request.chargeAbsent());
        return repository.save(settings);
    }
}
