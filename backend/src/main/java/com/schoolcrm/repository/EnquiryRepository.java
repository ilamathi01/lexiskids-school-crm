
package com.schoolcrm.repository;

import com.schoolcrm.entity.Enquiry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface EnquiryRepository extends JpaRepository<Enquiry, Long> {
    List<Enquiry> findByStage(String stage);
    List<Enquiry> findByStageIgnoreCase(String stage);
    List<Enquiry> findByFollowUpDone(Boolean followUpDone);
    List<Enquiry> findByFollowUpDoneFalseAndNextFollowUpDateLessThanEqual(LocalDate date);
    List<Enquiry> findByFollowUpDoneFalseAndNextFollowUpDateGreaterThan(LocalDate date);
}
