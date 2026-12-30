package com.schoolcrm.finance;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

import com.schoolcrm.finance.client.AcademicClient;
import com.schoolcrm.finance.controller.InternalFinanceController;
import com.schoolcrm.finance.entity.ServicePayment;
import com.schoolcrm.finance.repository.ExpenseRepository;
import com.schoolcrm.finance.repository.FeePaymentReceiptRepository;
import com.schoolcrm.finance.repository.FeePaymentRepository;
import com.schoolcrm.finance.repository.FeeRepository;
import com.schoolcrm.finance.repository.ServicePaymentRepository;
import com.schoolcrm.finance.service.ServicePaymentService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class FinanceCrossServiceTest {

    @Mock
    private ServicePaymentRepository servicePaymentRepository;
    @Mock
    private AcademicClient academicClient;
    @Mock
    private FeeRepository feeRepository;
    @Mock
    private FeePaymentRepository feePaymentRepository;
    @Mock
    private FeePaymentReceiptRepository receiptRepository;
    @Mock
    private ExpenseRepository expenseRepository;

    private ServicePaymentService servicePaymentService;
    private InternalFinanceController internalController;

    @BeforeEach
    void setUp() {
        servicePaymentService = new ServicePaymentService(servicePaymentRepository, academicClient);
        internalController = new InternalFinanceController(
                feeRepository,
                feePaymentRepository,
                receiptRepository,
                expenseRepository,
                servicePaymentRepository);
    }

    @Test
    void servicePaymentRejectsUnknownStudentFromAcademicService() {
        ServicePayment payment = new ServicePayment();
        payment.setServiceType("DAYCARE");
        payment.setStudentId(99L);
        payment.setAmount(new BigDecimal("1500.00"));
        payment.setPaymentMethod("UPI");

        when(academicClient.existsStudent(99L)).thenReturn(false);

        assertThatThrownBy(() -> servicePaymentService.create(payment))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("studentId");
    }

    @Test
    void servicePaymentPersistsWhenAcademicServiceConfirmsStudent() {
        ServicePayment payment = new ServicePayment();
        payment.setServiceType("DAYCARE");
        payment.setStudentId(5L);
        payment.setAmount(new BigDecimal("1500.00"));
        payment.setPaymentMethod("Cash");

        when(academicClient.existsStudent(5L)).thenReturn(true);
        when(servicePaymentRepository.save(payment)).thenReturn(payment);

        ServicePayment saved = servicePaymentService.create(payment);

        assertThat(saved.getServiceType()).isEqualTo("DAYCARE");
        verify(servicePaymentRepository).save(payment);
    }

    @Test
    void internalSummaryCalculatesSchoolShareIncomeAndNetIncome() {
        LocalDate start = LocalDate.of(2026, 4, 1);
        LocalDate end = LocalDate.of(2026, 4, 30);

        when(receiptRepository.getTotalCollection(any(), any())).thenReturn(new BigDecimal("10000.00"));
        when(feePaymentRepository.getTotalCollection(any(), any())).thenReturn(new BigDecimal("2000.00"));
        when(servicePaymentRepository.getTotalCollectionByServiceType(eq("DAYCARE"), any(), any()))
                .thenReturn(new BigDecimal("3000.00"));
        when(servicePaymentRepository.getTotalCollectionByServiceType(eq("EXTRA_CURRICULAR"), any(), any()))
                .thenReturn(new BigDecimal("4000.00"));
        when(servicePaymentRepository.getSchoolShareCollectionByServiceType(eq("EXTRA_CURRICULAR"), any(), any()))
                .thenReturn(new BigDecimal("1200.00"));
        when(expenseRepository.getTotalExpense(start, end.plusDays(1))).thenReturn(new BigDecimal("5000.00"));

        Map<String, Object> summary = internalController.summaryReport(start, end);

        assertThat(summary.get("income")).isEqualTo(new BigDecimal("16200.00"));
        assertThat(summary.get("expenses")).isEqualTo(new BigDecimal("5000.00"));
        assertThat(summary.get("netIncome")).isEqualTo(new BigDecimal("11200.00"));
    }

    @Test
    void internalStudentInUseDelegatesToFeeRepository() {
        when(feeRepository.hasLinkedStudentRecords(5L)).thenReturn(true);
        assertThat(internalController.isStudentInUse(5L)).containsEntry("inUse", true);
    }
}
