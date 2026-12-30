package com.schoolcrm.hr;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {"com.schoolcrm.hr", "com.schoolcrm.common"})
public class HrReportingServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(HrReportingServiceApplication.class, args);
    }
}
