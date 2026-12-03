package com.schoolcrm.engagement.repository;

import com.schoolcrm.engagement.entity.Enquiry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface EnquiryRepository extends JpaRepository<Enquiry, Long> {
    List<Enquiry> findByStage(String stage);
    List<Enquiry> findByFollowUpDoneFalseAndNextFollowUpDateLessThanEqual(LocalDate date);
}
