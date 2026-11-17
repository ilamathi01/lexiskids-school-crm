package com.schoolcrm;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:schoolcrm;DB_CLOSE_DELAY=-1",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "app.jwt.secret=VGhpc0lzRGV2ZWxvcG1lbnRPbmx5U2VjcmV0S2V5MzJC",
    "app.admin.username=test-admin@localhost",
    "app.admin.password=TestAdmin!Password2026",
    "spring.mail.username=",
    "spring.mail.password="
})
class SchoolCrmBackendApplicationTests {
    @Test
    void contextLoads() {
    }
}
