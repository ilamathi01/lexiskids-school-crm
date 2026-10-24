
package com.schoolcrm.controller;

import com.schoolcrm.entity.MessageTemplate;
import com.schoolcrm.service.MessageService;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
@CrossOrigin(origins = "http://localhost:8081")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    @GetMapping
    public List<MessageTemplate> getAllTemplates() {
        return messageService.getAllTemplates();
    }

    @GetMapping("/{id}")
    public MessageTemplate getTemplateById(@PathVariable Long id) {
        return messageService.getTemplateById(id);
    }

    @GetMapping("/channel/{channel}")
    public List<MessageTemplate> getByChannel(
        @PathVariable String channel
    ) {
        return messageService.getByChannel(channel);
    }

    @GetMapping("/search")
    public List<MessageTemplate> searchByTitle(
        @RequestParam String title
    ) {
        return messageService.searchByTitle(title);
    }

    @PostMapping
    public MessageTemplate createTemplate(
        @RequestBody MessageTemplate template
    ) {
        return messageService.createTemplate(template);
    }

    @PutMapping("/{id}")
    public MessageTemplate updateTemplate(
        @PathVariable Long id,
        @RequestBody MessageTemplate template
    ) {
        return messageService.updateTemplate(id, template);
    }

    @DeleteMapping("/{id}")
    public void deleteTemplate(@PathVariable Long id) {
        messageService.deleteTemplate(id);
    }
}
