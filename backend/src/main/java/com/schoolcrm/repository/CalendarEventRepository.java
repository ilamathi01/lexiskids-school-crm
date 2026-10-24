
package com.schoolcrm.repository;

import com.schoolcrm.entity.CalendarEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface CalendarEventRepository
        extends JpaRepository<CalendarEvent, Long> {

    List<CalendarEvent> findByEventDate(LocalDate eventDate);

    List<CalendarEvent> findByEventDateBetween(
        LocalDate startDate,
        LocalDate endDate
    );

    List<CalendarEvent> findByEventTypeIgnoreCase(String eventType);

    List<CalendarEvent> findByTitleContainingIgnoreCase(String title);

    List<CalendarEvent> findByEventDateGreaterThanEqualOrderByEventDateAsc(LocalDate eventDate);
}
