
package com.schoolcrm.academic.service;

import com.schoolcrm.academic.entity.CalendarEvent;
import com.schoolcrm.common.exception.ResourceNotFoundException;
import com.schoolcrm.academic.repository.CalendarEventRepository;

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
                new ResourceNotFoundException("Calendar event", "id", id)
            );
    }

    public List<CalendarEvent> getEventsByDate(LocalDate date) {
        return getEventsBetween(date, date);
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

        return calendarEventRepository.findOverlapping(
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
        event.setId(null);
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
        existing.setEventType(updatedEvent.getEventType());
        existing.setEndDate(updatedEvent.getEndDate());
        existing.setEventTime(updatedEvent.getEventTime());
        existing.setLocation(updatedEvent.getLocation());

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

        if (event.getEndDate() != null && event.getEndDate().isBefore(event.getEventDate())) {
            throw new IllegalArgumentException("End date cannot be before event date");
        }

        event.setTitle(event.getTitle().trim());
    }
}
