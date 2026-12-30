
package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.schoolcrm.dto.StudentRequest;
import com.schoolcrm.dto.StudentResponse;
import com.schoolcrm.entity.Parent;
import com.schoolcrm.entity.Student;
import com.schoolcrm.repository.ParentRepository;
import com.schoolcrm.repository.StudentRepository;
import com.schoolcrm.service.ParentService;
import com.schoolcrm.service.StudentService;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class ParentStudentFlowTest {

    @Test
    void createdParentCanBeLinkedToStudent() {

        ParentRepository parents =
            mock(ParentRepository.class);

        StudentRepository students =
            mock(StudentRepository.class);

        ParentService parentService =
            new ParentService(parents, students);

        StudentService studentService =
            new StudentService(
                students,
                parents,
                parentService,
                new ObjectMapper()
            );

        when(parents.save(any(Parent.class)))
            .thenAnswer(invocation -> {
                Parent parent = invocation.getArgument(0);
                parent.setId(7L);
                return parent;
            });

        Parent input = new Parent();
        input.setName(" Kavitha ");
        input.setPhone("9876543210");

        Parent saved = parentService.createParent(input);

        when(parents.findById(7L))
            .thenReturn(Optional.of(saved));

        when(students.save(any(Student.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        StudentRequest request = new StudentRequest();
        request.setStudentName("Meera");
        request.setParentId(saved.getId());
        request.setStatus("Active");
        request.setActivities(List.of());
        request.setDocuments(List.of());

        StudentResponse response =
            studentService.createStudent(request);

        assertEquals(7L, response.getParentId());
        assertEquals("Kavitha", response.getParentName());
        assertEquals("9876543210", response.getPhone());
    }

    @Test
    void createsParentWithStudentAndReturnsContactDetails() {

        ParentRepository parents =
            mock(ParentRepository.class);

        StudentRepository students =
            mock(StudentRepository.class);

        StudentService service =
            new StudentService(
                students,
                parents,
                new ParentService(parents, students),
                new ObjectMapper()
            );

        when(parents.save(any(Parent.class)))
            .thenAnswer(invocation -> {
                Parent parent = invocation.getArgument(0);
                parent.setId(8L);
                return parent;
            });

        when(students.save(any(Student.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        StudentRequest request = new StudentRequest();
        request.setStudentName("Meera");

        request.setParentDetails(
            new StudentRequest.ParentDetails(
                " Kavitha ",
                " 9876543210 ",
                "9876543210",
                " k@example.com ",
                " Main Street "
            )
        );

        StudentResponse response =
            service.createStudent(request);

        assertEquals(8L, response.getParentId());
        assertEquals("Kavitha", response.getParentName());
        assertEquals("9876543210", response.getPhone());
        assertEquals("k@example.com", response.getParentEmail());
        assertEquals("Main Street", response.getParentAddress());
    }

    @Test
    void rejectsMissingConflictingAndUpdateParentDetails() {

        ParentRepository parents =
            mock(ParentRepository.class);

        StudentRepository students =
            mock(StudentRepository.class);

        StudentService service =
            new StudentService(
                students,
                parents,
                new ParentService(parents, students),
                new ObjectMapper()
            );

        StudentRequest request = new StudentRequest();
        request.setStudentName("Meera");

        assertThrows(
            ResponseStatusException.class,
            () -> service.createStudent(request)
        );

        request.setParentDetails(
            new StudentRequest.ParentDetails(
                "Kavitha", "", "", "", ""
            )
        );

        request.setParentId(7L);

        assertThrows(
            ResponseStatusException.class,
            () -> service.createStudent(request)
        );

        request.setParentId(null);

        assertThrows(
            ResponseStatusException.class,
            () -> service.updateStudent(1L, request)
        );

        request.setParentDetails(
            new StudentRequest.ParentDetails(
                "  ", "", "", "", ""
            )
        );

        assertThrows(
            ResponseStatusException.class,
            () -> service.createStudent(request)
        );

        verify(parents, never()).save(any(Parent.class));
        verify(students, never()).save(any(Student.class));
    }
}
