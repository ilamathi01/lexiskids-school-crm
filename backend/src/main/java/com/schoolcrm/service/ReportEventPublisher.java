
package com.schoolcrm.service;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class ReportEventPublisher {

    private final ApplicationEventPublisher eventPublisher;

    public ReportEventPublisher(
            ApplicationEventPublisher eventPublisher) {
        this.eventPublisher = eventPublisher;
    }

    /**
     * Called by payment and expense services.
     * Event is published through Spring's application event system.
     */
    public void publish() {
        eventPublisher.publishEvent(new ReportsUpdatedEvent(this));
    }

    /**
     * This event is delivered only after successful transaction commit.
     */
    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void handleReportsUpdated(
            ReportsUpdatedEvent event) {

        // Forward the committed update to the SSE notification service.
        // Connect this handler to the existing SSE broadcaster.
    }

    public record ReportsUpdatedEvent(Object source) {
    }
}
