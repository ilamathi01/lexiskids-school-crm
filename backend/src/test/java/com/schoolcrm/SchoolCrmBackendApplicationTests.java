
package com.schoolcrm;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

@EnabledIfEnvironmentVariable(
    named = "SPRING_DATASOURCE_URL",
    matches = ".+"
)
@SpringBootTest(properties = {
    "spring.datasource.url=${SPRING_DATASOURCE_URL:${DB_URL:jdbc:postgresql://localhost:5432/schoolcrm_test}}",
    "spring.datasource.driver-class-name=org.postgresql.Driver",
    "spring.datasource.username=${SPRING_DATASOURCE_USERNAME:${DB_USERNAME:postgres}}",
    "spring.datasource.password=${SPRING_DATASOURCE_PASSWORD:${DB_PASSWORD:postgres}}",
    "spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect",
    "spring.jpa.hibernate.ddl-auto=update",
    "app.jwt.secret=${APP_JWT_SECRET:VGhpc0lzRGV2ZWxvcG1lbnRPbmx5U2VjcmV0S2V5MzJC}",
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
