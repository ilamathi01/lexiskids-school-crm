
package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.LocalDate;
import java.util.List;

import com.schoolcrm.entity.Staff;
import com.schoolcrm.exception.StaffInUseException;
import com.schoolcrm.repository.StaffRepository;
import com.schoolcrm.service.StaffAttendanceService;
import com.schoolcrm.service.StaffService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.transaction.annotation.Transactional;

@EnabledIfEnvironmentVariable(
    named = "PARENT_TEST_DATABASE_URL",
    matches = ".+"
)
@SpringBootTest(properties = {
    "spring.jpa.hibernate.ddl-auto=update",
    "app.jwt.secret=VGhpc0lzRGV2ZWxvcG1lbnRPbmx5U2VjcmV0S2V5MzJC",
    "app.admin.username=test-admin@localhost",
    "app.admin.password=TestAdmin!Password2026",
    "spring.mail.username=",
    "spring.mail.password="
})
@Sql(scripts = {
    "classpath:db/manual/20261203_staff_attendance.sql",
    "classpath:db/manual/20261203_staff_expense_files_payslips.sql"
})
@Transactional
class StaffAttendancePostgresTest {

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add(
            "spring.datasource.url",
            () -> System.getenv("PARENT_TEST_DATABASE_URL")
        );

        registry.add(
            "spring.datasource.username",
            () -> System.getenv("PARENT_TEST_DATABASE_USERNAME")
        );

        registry.add(
            "spring.datasource.password",
            () -> System.getenv("PARENT_TEST_DATABASE_PASSWORD")
        );
    }

    @Autowired
    private StaffAttendanceService attendance;

    @Autowired
    private StaffRepository staff;

    @Autowired
    private StaffService staffService;

    private Staff createStaff(String code) {
        Staff record = new Staff();
        record.setStaffCode(code);
        record.setName("Test");
        record.setPhone("123");
        record.setActive(1);

        return staff.saveAndFlush(record);
    }

    @Test
    void persistsAndUpdatesMarksByStaffAndDate() {

        Staff first = createStaff("ATT1");
        Staff second = createStaff("ATT2");

        LocalDate date = LocalDate.of(2026, 12, 3);

        attendance.save(
            new StaffAttendanceService.Register(
                date,
                List.of(
                    new StaffAttendanceService.Mark(
                        first.getId(),
                        "Absent"
                    ),
                    new StaffAttendanceService.Mark(
                        second.getId(),
                        "Present"
                    )
                )
            )
        );

        attendance.save(
            new StaffAttendanceService.Register(
                date,
                List.of(
                    new StaffAttendanceService.Mark(
                        first.getId(),
                        "Late"
                    )
                )
            )
        );

        assertEquals(
            List.of(
                new StaffAttendanceService.Mark(
                    first.getId(),
                    "LATE"
                ),
                new StaffAttendanceService.Mark(
                    second.getId(),
                    "PRESENT"
                )
            ),
            attendance.byDate(date)
        );

        assertEquals(
            List.of(),
            attendance.byDate(date.plusDays(1))
        );

        assertThrows(
            StaffInUseException.class,
            () -> staffService.deleteStaff(first.getId())
        );
    }

    @Test
    void rejectsDuplicateOrMissingStaffWithoutSavingOtherMarks() {

        Staff first = createStaff("ATT3");

        LocalDate date = LocalDate.of(2026, 12, 3);

        assertThrows(
            IllegalArgumentException.class,
            () -> attendance.save(
                new StaffAttendanceService.Register(
                    date,
                    List.of(
                        new StaffAttendanceService.Mark(
                            first.getId(),
                            "Present"
                        ),
                        new StaffAttendanceService.Mark(
                            first.getId(),
                            "Absent"
                        )
                    )
                )
            )
        );

        assertEquals(
            List.of(),
            attendance.byDate(date)
        );
    }
}
