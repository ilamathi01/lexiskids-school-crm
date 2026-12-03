package com.schoolcrm;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@org.springframework.boot.persistence.autoconfigure.EntityScan("com.schoolcrm.student.entity")
@org.springframework.data.jpa.repository.config.EnableJpaRepositories("com.schoolcrm.student.repository")
@org.springframework.context.annotation.PropertySource("classpath:student.properties")
public class StudentServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(StudentServiceApplication.class, args);
	}

}
