package com.schoolcrm;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@org.springframework.boot.persistence.autoconfigure.EntityScan("com.schoolcrm.attendance.entity")
@org.springframework.data.jpa.repository.config.EnableJpaRepositories("com.schoolcrm.attendance.repository")
@org.springframework.context.annotation.PropertySource("classpath:attendance.properties")
public class AttendanceServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(AttendanceServiceApplication.class, args);
	}

}
