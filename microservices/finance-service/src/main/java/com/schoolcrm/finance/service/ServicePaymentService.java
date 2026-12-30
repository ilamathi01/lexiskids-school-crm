package com.schoolcrm.finance.service;

import com.schoolcrm.finance.client.AcademicClient;
import com.schoolcrm.finance.entity.ServicePayment;
import com.schoolcrm.finance.repository.ServicePaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Set;

@Service
public class ServicePaymentService {
    private static final Set<String> TYPES = Set.of("DAYCARE", "EXTRA_CURRICULAR");
    private final ServicePaymentRepository payments;
    private final AcademicClient academicClient;

    public ServicePaymentService(ServicePaymentRepository payments, AcademicClient academicClient) {
        this.payments = payments;
        this.academicClient = academicClient;
    }

    @Transactional
    public ServicePayment create(ServicePayment input) {
        if (input == null) throw new IllegalArgumentException("Payment details are required");
        String type = input.getServiceType() == null ? "" : input.getServiceType().trim().toUpperCase(Locale.ROOT);
        if (!TYPES.contains(type)) throw new IllegalArgumentException("serviceType must be DAYCARE or EXTRA_CURRICULAR");
        if (input.getStudentId() == null || !academicClient.existsStudent(input.getStudentId())) throw new IllegalArgumentException("Valid studentId is required");
        if (input.getAmount() == null || input.getAmount().compareTo(BigDecimal.ZERO) <= 0
                || input.getAmount().scale() > 2) {
            throw new IllegalArgumentException("Payment amount must be positive with at most two decimal places");
        }
        if (input.getPaymentMethod() == null || input.getPaymentMethod().isBlank()
                || input.getPaymentMethod().trim().length() > 40) {
            throw new IllegalArgumentException("Payment method is required and must be at most 40 characters");
        }
        if (input.getReceiptNumber() != null && input.getReceiptNumber().trim().length() > 80) {
            throw new IllegalArgumentException("Receipt number must be at most 80 characters");
        }
        if (input.getDescription() != null && input.getDescription().length() > 300) {
            throw new IllegalArgumentException("Description must be at most 300 characters");
        }
        if (input.getReceiptNumber() != null) {
            String receipt = input.getReceiptNumber().trim();
            input.setReceiptNumber(receipt.isEmpty() ? null : receipt);
            if (input.getReceiptNumber() != null && payments.existsByReceiptNumber(input.getReceiptNumber())) {
                throw new IllegalArgumentException("Receipt number already exists");
            }
        }
        input.setServiceType(type);
        if ("EXTRA_CURRICULAR".equals(type)) {
            BigDecimal school = input.getSchoolSharePercent();
            BigDecimal provider = input.getProviderSharePercent();
            if (school == null || provider == null || school.signum() < 0 || provider.signum() < 0
                    || school.compareTo(new BigDecimal("100")) > 0
                    || provider.compareTo(new BigDecimal("100")) > 0
                    || school.scale() > 2 || provider.scale() > 2
                    || school.add(provider).compareTo(new BigDecimal("100.00")) != 0) {
                throw new IllegalArgumentException("Extra-curricular schoolSharePercent and providerSharePercent must be non-negative and total exactly 100");
            }
        } else {
            input.setSchoolSharePercent(null);
            input.setProviderSharePercent(null);
        }
        input.setPaymentMethod(input.getPaymentMethod().trim());
        input.setPaymentDate(input.getPaymentDate() == null ? LocalDateTime.now() : input.getPaymentDate());
        input.setDescription(input.getDescription() == null ? null : input.getDescription().trim());
        return payments.save(input);
    }
}
