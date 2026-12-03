
package com.schoolcrm.repository;

import com.schoolcrm.entity.MessageTemplate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MessageRepository
        extends JpaRepository<MessageTemplate, Long> {

    List<MessageTemplate> findByChannelIgnoreCase(String channel);

    List<MessageTemplate> findByTitleContainingIgnoreCase(String title);
}
