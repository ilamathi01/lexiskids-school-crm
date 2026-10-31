
package com.schoolcrm.service;

import com.schoolcrm.entity.Enquiry;
import com.schoolcrm.repository.EnquiryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

@Service
public class EnquiryService {

    private final EnquiryRepository repository;

    public EnquiryService(EnquiryRepository repository) {
        this.repository = repository;
    }

    public List<Enquiry> getAll() {
        return repository.findAll();
    }

    public Enquiry getById(Long id) {
        return repository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Enquiry not found: " + id));
    }

    public List<Enquiry> getByStage(String stage) {
        return repository.findByStage(stage);
    }

    public List<Enquiry> getFollowUpsDue() {
        LocalDate today = LocalDate.now();
        return repository.findAll().stream()
            .filter(e -> !e.isFollowUpDone())
            .filter(e -> e.getNextFollowUpDate() != null)
            .filter(e -> !e.getNextFollowUpDate().isAfter(today))
            .toList();
    }

    @Transactional
    public Enquiry markFollowUpDone(Long id, boolean done) {
        Enquiry enquiry = getById(id);
        enquiry.setFollowUpDone(done);
        return repository.save(enquiry);
    }

    @Transactional
    public Enquiry create(Enquiry enquiry) {
        enquiry.setId(null);

        if (enquiry.getStage() == null || enquiry.getStage().isBlank()) {
            enquiry.setStage("New Enquiry");
        }

        if (enquiry.getEnquiryDate() == null) {
            enquiry.setEnquiryDate(LocalDate.now());
        }

        return repository.save(enquiry);
    }

    @Transactional
    public Enquiry update(Long id, Enquiry input) {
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
    public void delete(Long id) {
        repository.delete(getById(id));
    }
}
