
package com.schoolcrm.engagement.repository;

import com.schoolcrm.engagement.entity.CalendarEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface CalendarEventRepository
        extends JpaRepository<CalendarEvent, Long> {

    List<CalendarEvent> findByEventDate(LocalDate eventDate);

    List<CalendarEvent> findByEventDateBetween(
        LocalDate startDate,
        LocalDate endDate
    );

    @Query("""
        select e from CalendarEvent e
        where e.eventDate <= :endDate
          and (e.endDate >= :startDate or (e.endDate is null and e.eventDate >= :startDate))
        order by e.eventDate, e.eventTime, e.id
        """)
    List<CalendarEvent> findOverlapping(
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );

    List<CalendarEvent> findByEventTypeIgnoreCase(String eventType);

    List<CalendarEvent> findByTitleContainingIgnoreCase(String title);
}
