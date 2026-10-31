
package com.schoolcrm.controller;

import com.schoolcrm.entity.CalendarEvent;
import com.schoolcrm.service.CalendarService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/calendar")
@CrossOrigin(origins = "http://localhost:8081")
public class CalendarController {

    private final CalendarService calendarService;

    public CalendarController(CalendarService calendarService) {
        this.calendarService = calendarService;
    }

    @GetMapping
    public List<CalendarEvent> getAllEvents() {
        return calendarService.getAllEvents();
    }

    @GetMapping("/{id}")
    public CalendarEvent getEventById(@PathVariable Long id) {
        return calendarService.getEventById(id);
    }

    @GetMapping("/date/{date}")
    public List<CalendarEvent> getEventsByDate(
        @PathVariable
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate date
    ) {
        return calendarService.getEventsByDate(date);
    }

    @GetMapping("/range")
    public List<CalendarEvent> getEventsBetween(
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,

        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate
    ) {
        return calendarService.getEventsBetween(startDate, endDate);
    }

    @GetMapping("/type/{eventType}")
    public List<CalendarEvent> getEventsByType(
        @PathVariable String eventType
    ) {
        return calendarService.getEventsByType(eventType);
    }

    @GetMapping("/search")
    public List<CalendarEvent> searchEvents(
        @RequestParam String title
    ) {
        return calendarService.searchEvents(title);
    }

    @PostMapping
    public CalendarEvent createEvent(
        @RequestBody CalendarEvent event
    ) {
        return calendarService.createEvent(event);
    }

    @PutMapping("/{id}")
    public CalendarEvent updateEvent(
        @PathVariable Long id,
        @RequestBody CalendarEvent event
    ) {
        return calendarService.updateEvent(id, event);
    }

    @DeleteMapping("/{id}")
    public void deleteEvent(@PathVariable Long id) {
        calendarService.deleteEvent(id);
    }
}
