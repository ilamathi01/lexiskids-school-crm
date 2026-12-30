
package com.schoolcrm.academic.repository;

import com.schoolcrm.academic.entity.Enquiry;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface EnquiryRepository
        extends JpaRepository<Enquiry, Long> {

    // Existing method
    List<Enquiry> findByStage(String stage);

    // Existing method
    List<Enquiry> findByFollowUpDoneFalseAndNextFollowUpDateLessThanEqual(
        LocalDate date
    );

    // Reports: enquiry records in an inclusive enquiry-date range.
    List<Enquiry> findByEnquiryDateBetweenOrderByEnquiryDateDesc(
        LocalDate startDate, LocalDate endDate
    );

    // Reports: scheduled follow-ups in an inclusive range that are not completed.
    List<Enquiry> findByNextFollowUpDateBetweenAndFollowUpDoneFalseOrderByNextFollowUpDateAsc(
        LocalDate startDate, LocalDate endDate
    );

    // Dashboard: Current month new enquiries
    @Query("""
        SELECT COUNT(e)
        FROM Enquiry e
        WHERE e.enquiryDate >= :startDate
          AND e.enquiryDate < :endDate
    """)
    Long countMonthlyEnquiries(
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );

    // Existing dashboard method
    Long countByFollowUpDoneFalseAndNextFollowUpDateLessThanEqual(
        LocalDate date
    );

    // Dashboard: Count pending and overdue follow-ups.
    // Lost enquiries are excluded.
    @Query("""
        SELECT COUNT(e)
        FROM Enquiry e
        WHERE e.followUpDone = false
          AND e.nextFollowUpDate <= :date
          AND LOWER(e.stage) <> 'lost'
    """)
    Long countOpenFollowUpsDue(
        @Param("date") LocalDate date
    );
}
