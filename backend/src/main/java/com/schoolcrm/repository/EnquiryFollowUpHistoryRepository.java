package com.schoolcrm.repository;

import com.schoolcrm.entity.EnquiryFollowUpHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface EnquiryFollowUpHistoryRepository extends JpaRepository<EnquiryFollowUpHistory, Long> {
    List<EnquiryFollowUpHistory> findByEventAtGreaterThanEqualAndEventAtLessThanOrderByEventAtDesc(
        LocalDateTime start, LocalDateTime end);
}
