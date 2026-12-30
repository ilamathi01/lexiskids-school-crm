package com.schoolcrm.academic;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.schoolcrm.academic.client.FinanceClient;
import com.schoolcrm.academic.controller.InternalAcademicController;
import com.schoolcrm.academic.entity.Student;
import com.schoolcrm.academic.repository.AttendanceRepository;
import com.schoolcrm.academic.repository.EnquiryFollowUpHistoryRepository;
import com.schoolcrm.academic.repository.EnquiryRepository;
import com.schoolcrm.academic.repository.ParentRepository;
import com.schoolcrm.academic.repository.StudentRepository;
import com.schoolcrm.academic.service.ParentService;
import com.schoolcrm.academic.service.StudentService;
import com.schoolcrm.common.exception.StudentInUseException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class StudentDeletionDelegationTest {

    @Mock
    private StudentRepository studentRepository;
    @Mock
    private ParentRepository parentRepository;
    @Mock
    private ParentService parentService;
    @Mock
    private FinanceClient financeClient;
    @Mock
    private AttendanceRepository attendanceRepository;
    @Mock
    private EnquiryRepository enquiryRepository;
    @Mock
    private EnquiryFollowUpHistoryRepository followUpHistoryRepository;

    private StudentService studentService;
    private InternalAcademicController internalController;

    @BeforeEach
    void setUp() {
        studentService = new StudentService(
                studentRepository,
                parentRepository,
                parentService,
                new ObjectMapper(),
                financeClient);
        internalController = new InternalAcademicController(
                studentRepository,
                attendanceRepository,
                enquiryRepository,
                followUpHistoryRepository);
    }

    @Test
    void deleteBlocksWhenFinanceServiceReportsLinkedRecords() {
        Student student = new Student();
        ReflectionTestUtils.setField(student, "id", 10L);
        when(studentRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(student));
        when(studentRepository.hasLinkedRecords(10L)).thenReturn(false);
        when(financeClient.hasLinkedStudentRecords(10L)).thenReturn(true);

        assertThatThrownBy(() -> studentService.deleteStudent(10L))
                .isInstanceOf(StudentInUseException.class);

        verify(studentRepository, never()).delete(student);
    }

    @Test
    void deleteSucceedsWhenNoLocalOrFinanceLinksExist() {
        Student student = new Student();
        ReflectionTestUtils.setField(student, "id", 11L);
        when(studentRepository.findByIdForUpdate(11L)).thenReturn(Optional.of(student));
        when(studentRepository.hasLinkedRecords(11L)).thenReturn(false);
        when(financeClient.hasLinkedStudentRecords(11L)).thenReturn(false);

        studentService.deleteStudent(11L);

        verify(studentRepository).delete(student);
    }

    @Test
    void internalExistsEndpointDelegatesToRepository() {
        when(studentRepository.existsById(10L)).thenReturn(true);
        assertThat(internalController.studentExists(10L)).containsEntry("exists", true);
    }
}
