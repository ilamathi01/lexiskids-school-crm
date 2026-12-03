package com.schoolcrm.service;

import com.schoolcrm.engagement.entity.Enquiry;
import com.schoolcrm.engagement.repository.EnquiryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Service
public class EnquiryService {
    private static final Set<String> STAGES = Set.of(
            "New Enquiry", "Contacted", "Visit", "Trial", "Follow-up", "Admission", "Lost");

    private final EnquiryRepository repository;

    public EnquiryService(EnquiryRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public long count() { return repository.count(); }

    @Transactional(readOnly = true)
    public List<Enquiry> getAll() { return repository.findAll(); }

    @Transactional(readOnly = true)
    public Enquiry getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Enquiry not found: " + id));
    }

    @Transactional(readOnly = true)
    public List<Enquiry> getByStage(String stage) {
        if (stage == null || !STAGES.contains(stage)) {
            throw new IllegalArgumentException("Invalid enquiry stage");
        }
        return repository.findByStage(stage);
    }

    @Transactional(readOnly = true)
    public List<Enquiry> getFollowUpsDue() {
        return repository.findByFollowUpDoneFalseAndNextFollowUpDateLessThanEqual(LocalDate.now());
    }

    @Transactional
    public Enquiry markFollowUpDone(Long id, boolean done) {
        Enquiry enquiry = getById(id);
        enquiry.setFollowUpDone(done);
        return repository.save(enquiry);
    }

    @Transactional
    public Enquiry create(Enquiry enquiry) {
        normalizeAndValidate(enquiry);
        enquiry.setId(null);
        if (enquiry.getStage() == null || enquiry.getStage().isBlank()) enquiry.setStage("New Enquiry");
        if (enquiry.getEnquiryDate() == null) enquiry.setEnquiryDate(LocalDate.now());
        return repository.save(enquiry);
    }

    @Transactional
    public Enquiry update(Long id, Enquiry input) {
        normalizeAndValidate(input);
        Enquiry enquiry = getById(id);
        enquiry.setArea(input.getArea());
        enquiry.setChildName(input.getChildName());
        enquiry.setDateOfBirth(input.getDateOfBirth());
        enquiry.setExpectedJoiningDate(input.getExpectedJoiningDate());
        enquiry.setInterestedClass(input.getInterestedClass());
        enquiry.setNextFollowUpDate(input.getNextFollowUpDate());
        enquiry.setNotes(input.getNotes());
        enquiry.setParentName(input.getParentName());
        enquiry.setPhone(input.getPhone());
        enquiry.setSource(input.getSource());
        enquiry.setStage(input.getStage());
        enquiry.setWhatsappNumber(input.getWhatsappNumber());
        enquiry.setFollowUpDone(input.isFollowUpDone());
        return repository.save(enquiry);
    }

    @Transactional
    public void delete(Long id) { repository.delete(getById(id)); }

    private void normalizeAndValidate(Enquiry enquiry) {
        if (enquiry == null) throw new IllegalArgumentException("Enquiry details are required");
        if (blank(enquiry.getParentName())) throw new IllegalArgumentException("Parent name is required");
        if (blank(enquiry.getChildName())) throw new IllegalArgumentException("Child name is required");
        if (blank(enquiry.getPhone())) throw new IllegalArgumentException("Phone number is required");
        if (blank(enquiry.getInterestedClass())) throw new IllegalArgumentException("Interested class is required");
        if (enquiry.getParentName().trim().length() > 150
                || enquiry.getChildName().trim().length() > 100
                || enquiry.getPhone().trim().length() > 40) {
            throw new IllegalArgumentException("Enquiry contact fields exceed their maximum length");
        }
        if (enquiry.getStage() == null || enquiry.getStage().isBlank()) {
            enquiry.setStage("New Enquiry");
        }
        if (!STAGES.contains(enquiry.getStage())) throw new IllegalArgumentException("Invalid enquiry stage");
        if (enquiry.getSource() != null && enquiry.getSource().length() > 100) {
            throw new IllegalArgumentException("Lead source is too long");
        }
        if (enquiry.getEnquiryDate() != null && enquiry.getExpectedJoiningDate() != null
                && enquiry.getExpectedJoiningDate().isBefore(enquiry.getEnquiryDate())) {
            throw new IllegalArgumentException("Expected joining date cannot be before enquiry date");
        }
        if (enquiry.getWhatsappNumber() == null || enquiry.getWhatsappNumber().isBlank()) {
            enquiry.setWhatsappNumber(enquiry.getPhone().trim());
        }
        enquiry.setParentName(enquiry.getParentName().trim());
        enquiry.setChildName(enquiry.getChildName().trim());
        enquiry.setPhone(enquiry.getPhone().trim());
        enquiry.setInterestedClass(enquiry.getInterestedClass().trim());
    }

    private boolean blank(String value) { return value == null || value.isBlank(); }
}
