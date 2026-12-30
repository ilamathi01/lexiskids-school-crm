
package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

import java.util.Optional;

import com.schoolcrm.entity.Staff;
import com.schoolcrm.exception.StaffInUseException;
import com.schoolcrm.exception.StaffNotFoundException;
import com.schoolcrm.repository.SalaryRepository;
import com.schoolcrm.repository.StaffRepository;
import com.schoolcrm.repository.TeacherClassRepository;
import com.schoolcrm.service.StaffService;

import org.junit.jupiter.api.Test;

class StaffDeletionTest {

    private final StaffRepository staff =
        mock(StaffRepository.class);

    private final SalaryRepository salaries =
        mock(SalaryRepository.class);

    private final TeacherClassRepository classes =
        mock(TeacherClassRepository.class);

    private final StaffService service =
        new StaffService(staff, salaries, classes);

    @Test
    void deletesStaffWithoutLinkedRecords() {

        Staff record = new Staff();

        when(staff.findByIdForUpdate(12L))
            .thenReturn(Optional.of(record));

        service.deleteStaff(12L);

        verify(staff).delete(record);
    }

    @Test
    void blocksDeletionWhenSalaryOrClassRecordsExist() {

        when(staff.findByIdForUpdate(12L))
            .thenReturn(Optional.of(new Staff()));

        when(salaries.existsByStaffId(12L))
            .thenReturn(true, false);

        when(classes.existsByStaffId(12L))
            .thenReturn(true);

        assertThrows(
            StaffInUseException.class,
            () -> service.deleteStaff(12L)
        );

        assertThrows(
            StaffInUseException.class,
            () -> service.deleteStaff(12L)
        );

        verify(staff, never()).delete(any());
    }

    @Test
    void rejectsMissingStaff() {

        when(staff.findByIdForUpdate(12L))
            .thenReturn(Optional.empty());

        assertThrows(
            StaffNotFoundException.class,
            () -> service.deleteStaff(12L)
        );

        verify(staff, never()).delete(any());
    }

    @Test
    void blocksDeletionWhenPayslipHistoryExists() {

        when(staff.findByIdForUpdate(12L))
            .thenReturn(Optional.of(new Staff()));

        when(salaries.existsPayslipsByStaffId(12L))
            .thenReturn(true);

        assertThrows(
            StaffInUseException.class,
            () -> service.deleteStaff(12L)
        );

        verify(staff, never()).delete(any());
    }

    @Test
    void blocksDeletionWhenAttendanceExists() {

        when(staff.findByIdForUpdate(12L))
            .thenReturn(Optional.of(new Staff()));

        when(staff.hasAttendance(12L))
            .thenReturn(true);

        assertThrows(
            StaffInUseException.class,
            () -> service.deleteStaff(12L)
        );

        verify(staff, never()).delete(any());
    }
}
