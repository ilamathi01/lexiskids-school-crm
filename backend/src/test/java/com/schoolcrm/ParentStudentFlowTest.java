package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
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

class ParentStudentFlowTest {
    @Test
    void createdParentCanBeLinkedToStudent() {
        ParentRepository parents = mock(ParentRepository.class);
        StudentRepository students = mock(StudentRepository.class);
        ParentService parentService = new ParentService(parents, students);
        StudentService studentService = new StudentService(students, parents, new ObjectMapper());
        when(parents.save(any(Parent.class))).thenAnswer(invocation -> {
            Parent parent = invocation.getArgument(0);
            parent.setId(7L);
            return parent;
        });
        Parent input = new Parent();
        input.setName(" Kavitha ");
        input.setPhone("9876543210");
        Parent saved = parentService.createParent(input);
        when(parents.existsById(7L)).thenReturn(true);
        when(parents.findById(7L)).thenReturn(Optional.of(saved));
        when(students.save(any(Student.class))).thenAnswer(invocation -> invocation.getArgument(0));

        StudentRequest request = new StudentRequest();
        request.setStudentName("Meera");
        request.setParentId(saved.getId());
        request.setStatus("Active");
        request.setActivities(List.of());
        request.setDocuments(List.of());
        StudentResponse response = studentService.createStudent(request);

        assertEquals(7L, response.getParentId());
        assertEquals("Kavitha", response.getParentName());
        assertEquals("9876543210", response.getPhone());
    }
}
