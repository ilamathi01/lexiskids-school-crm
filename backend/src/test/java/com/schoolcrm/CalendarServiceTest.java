
package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import com.schoolcrm.entity.CalendarEvent;
import com.schoolcrm.repository.CalendarEventRepository;
import com.schoolcrm.service.CalendarService;

import org.junit.jupiter.api.Test;

class CalendarServiceTest {

    private final CalendarEventRepository repository =
        mock(CalendarEventRepository.class);

    private final CalendarService service =
        new CalendarService(repository);

    @Test
    void retrievesEventsOverlappingTheRequestedRange() {

        LocalDate start = LocalDate.of(2026, 12, 1);
        LocalDate end = LocalDate.of(2026, 12, 31);

        CalendarEvent spanningEvent = new CalendarEvent();

        spanningEvent.setEventDate(start.minusDays(1));
        spanningEvent.setEndDate(start.plusDays(2));

        when(repository.findOverlapping(start, end))
            .thenReturn(List.of(spanningEvent));

        assertEquals(
            List.of(spanningEvent),
            service.getEventsBetween(start, end)
        );

        verify(repository).findOverlapping(start, end);
    }

    @Test
    void savesFrontendEventFieldsAndRejectsAnInvalidEndDate() {

        CalendarEvent event = new CalendarEvent();

        event.setTitle(" Event ");
        event.setEventDate(LocalDate.of(2026, 12, 1));
        event.setEndDate(LocalDate.of(2026, 12, 3));
        event.setEventTime(LocalTime.of(9, 30));
        event.setLocation("Hall");

        when(repository.save(event)).thenReturn(event);

        CalendarEvent saved = service.createEvent(event);

        assertEquals("Event", saved.getTitle());

        assertEquals(
            LocalDate.of(2026, 12, 3),
            saved.getEndDate()
        );

        assertEquals(
            LocalTime.of(9, 30),
            saved.getEventTime()
        );

        assertEquals("Hall", saved.getLocation());

        CalendarEvent invalid = new CalendarEvent();

        invalid.setTitle("Event");
        invalid.setEventDate(LocalDate.of(2026, 12, 3));
        invalid.setEndDate(LocalDate.of(2026, 12, 1));

        assertThrows(
            IllegalArgumentException.class,
            () -> service.createEvent(invalid)
        );

        verify(repository, never()).save(invalid);
    }

    @Test
    void updatesAllCalendarFields() {

        CalendarEvent existing = new CalendarEvent();
        CalendarEvent update = new CalendarEvent();

        update.setTitle("Workshop");
        update.setEventDate(LocalDate.of(2026, 12, 1));
        update.setEndDate(LocalDate.of(2026, 12, 2));
        update.setEventTime(LocalTime.of(14, 0));
        update.setLocation("Classroom");

        when(repository.findById(3L))
            .thenReturn(Optional.of(existing));

        when(repository.save(existing))
            .thenReturn(existing);

        CalendarEvent saved = service.updateEvent(3L, update);

        assertEquals(update.getEndDate(), saved.getEndDate());
        assertEquals(update.getEventTime(), saved.getEventTime());
        assertEquals(update.getLocation(), saved.getLocation());
    }
}
