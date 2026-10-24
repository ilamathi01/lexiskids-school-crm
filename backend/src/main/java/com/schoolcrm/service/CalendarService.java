
package com.schoolcrm.service;

import com.schoolcrm.entity.CalendarEvent;
import com.schoolcrm.repository.CalendarEventRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class CalendarService {

    private final CalendarEventRepository calendarEventRepository;

    public CalendarService(
        CalendarEventRepository calendarEventRepository
    ) {
        this.calendarEventRepository = calendarEventRepository;
    }

    public List<CalendarEvent> getAllEvents() {
        return calendarEventRepository.findAll();
    }

    public CalendarEvent getEventById(Long id) {
        return calendarEventRepository.findById(id)
            .orElseThrow(() ->
                new RuntimeException("Calendar event not found: " + id)
            );
    }

    public List<CalendarEvent> getEventsByDate(LocalDate date) {
        return calendarEventRepository.findByEventDate(date);
    }

    public List<CalendarEvent> getEventsBetween(
        LocalDate startDate,
        LocalDate endDate
    ) {
        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException(
                "Start date and end date are required"
            );
        }

        if (startDate.isAfter(endDate)) {
            throw new IllegalArgumentException(
                "Start date cannot be after end date"
            );
        }

        return calendarEventRepository.findByEventDateBetween(
            startDate, endDate
        );
    }

    public List<CalendarEvent> getEventsByType(String eventType) {
        return calendarEventRepository
            .findByEventTypeIgnoreCase(eventType);
    }

    public List<CalendarEvent> searchEvents(String title) {
        return calendarEventRepository
            .findByTitleContainingIgnoreCase(title);
    }

    @Transactional
    public CalendarEvent createEvent(CalendarEvent event) {
        validateEvent(event);
        return calendarEventRepository.save(event);
    }

    @Transactional
    public CalendarEvent updateEvent(
        Long id,
        CalendarEvent updatedEvent
    ) {
        validateEvent(updatedEvent);

        CalendarEvent existing = getEventById(id);

        existing.setTitle(updatedEvent.getTitle().trim());
        existing.setDescription(updatedEvent.getDescription());
        existing.setEventDate(updatedEvent.getEventDate());
        existing.setTime(updatedEvent.getTime());
        existing.setEventType(updatedEvent.getEventType());

        return calendarEventRepository.save(existing);
    }

    @Transactional
    public void deleteEvent(Long id) {
        CalendarEvent event = getEventById(id);
        calendarEventRepository.delete(event);
    }

    private void validateEvent(CalendarEvent event) {
        if (event == null) {
            throw new IllegalArgumentException(
                "Event details are required"
            );
        }

        if (event.getTitle() == null
                || event.getTitle().isBlank()) {
            throw new IllegalArgumentException(
                "Event title is required"
            );
        }

        if (event.getEventDate() == null) {
            throw new IllegalArgumentException(
                "Event date is required"
            );
        }

        event.setTitle(event.getTitle().trim());
    }
}
