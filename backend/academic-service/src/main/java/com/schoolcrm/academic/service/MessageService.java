
package com.schoolcrm.academic.service;

import com.schoolcrm.academic.entity.MessageTemplate;
import com.schoolcrm.common.exception.ResourceNotFoundException;
import com.schoolcrm.academic.repository.MessageTemplateRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class MessageService {

    private final MessageTemplateRepository repository;

    public MessageService(MessageTemplateRepository repository) {
        this.repository = repository;
    }

    public List<MessageTemplate> getAllTemplates() {
        return repository.findAll();
    }

    public MessageTemplate getTemplateById(Long id) {
        return repository.findById(id)
            .orElseThrow(() ->
                new ResourceNotFoundException("Message template", "id", id)
            );
    }

    public List<MessageTemplate> getByChannel(String channel) {
        return repository.findByChannelIgnoreCase(channel);
    }

    public List<MessageTemplate> searchByTitle(String title) {
        return repository.findByTitleContainingIgnoreCase(title);
    }

    @Transactional
    public MessageTemplate createTemplate(MessageTemplate template) {
        validate(template);
        template.setId(null);
        return repository.save(template);
    }

    @Transactional
    public MessageTemplate updateTemplate(
        Long id, MessageTemplate updated
    ) {
        validate(updated);

        MessageTemplate existing = getTemplateById(id);
        existing.setTitle(updated.getTitle().trim());
        existing.setMessageContent(updated.getMessageContent().trim());
        existing.setChannel(updated.getChannel().trim().toUpperCase());

        return repository.save(existing);
    }

    @Transactional
    public void deleteTemplate(Long id) {
        repository.delete(getTemplateById(id));
    }

    private void validate(MessageTemplate template) {
        if (template == null
                || template.getTitle() == null
                || template.getTitle().isBlank()) {
            throw new IllegalArgumentException("Title is required");
        }

        if (template.getMessageContent() == null
                || template.getMessageContent().isBlank()) {
            throw new IllegalArgumentException(
                "Message content is required"
            );
        }

        if (template.getChannel() == null
                || template.getChannel().isBlank()) {
            throw new IllegalArgumentException(
                "Channel is required"
            );
        }

        String channel = template.getChannel().trim().toUpperCase();

        if (!List.of("WHATSAPP", "SMS", "EMAIL").contains(channel)) {
            throw new IllegalArgumentException(
                "Channel must be WHATSAPP, SMS, or EMAIL"
            );
        }

        template.setTitle(template.getTitle().trim());
        template.setChannel(channel);
    }
}
