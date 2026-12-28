
package com.schoolcrm.repository;

import com.schoolcrm.entity.Enquiry;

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

    // Dashboard: Today's and overdue follow-ups
    Long countByFollowUpDoneFalseAndNextFollowUpDateLessThanEqual(
        LocalDate date
    );
}
