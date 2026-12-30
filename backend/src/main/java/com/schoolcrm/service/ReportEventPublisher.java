
package com.schoolcrm.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ReportEventPublisher {

    private final Set<SseEmitter> clients =
            ConcurrentHashMap.newKeySet();

    /**
     * Register a dashboard/report client.
     */
    public SseEmitter subscribe() {

        SseEmitter emitter = new SseEmitter(0L);

        clients.add(emitter);

        emitter.onCompletion(() -> clients.remove(emitter));

        emitter.onTimeout(() -> {
            clients.remove(emitter);
            emitter.complete();
        });

        emitter.onError(error -> clients.remove(emitter));

        try {
            emitter.send(
                    SseEmitter.event()
                            .name("connected")
                            .data("ok")
            );
        } catch (IOException exception) {
            clients.remove(emitter);
            emitter.completeWithError(exception);
        }

        return emitter;
    }

    /**
     * Called by transactional services.
     * Event will be broadcast only after transaction commits.
     */
    public void publish() {

        eventPublisher.publishEvent(
                new ReportsUpdatedEvent()
        );
    }

    private final org.springframework.context.ApplicationEventPublisher
            eventPublisher;

    public ReportEventPublisher(
            org.springframework.context.ApplicationEventPublisher eventPublisher) {
        this.eventPublisher = eventPublisher;
    }

    /**
     * Broadcast after successful database transaction commit.
     */
    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void handleReportsUpdated(
            ReportsUpdatedEvent event) {

        for (SseEmitter emitter : clients) {

            try {
                emitter.send(
                        SseEmitter.event()
                                .name("reports-updated")
                                .data("refresh")
                );

            } catch (IOException | IllegalStateException exception) {

                clients.remove(emitter);

                try {
                    emitter.completeWithError(exception);
                } catch (Exception ignored) {
                    // Emitter may already be completed.
                }
            }
        }
    }

    /**
     * Internal application event.
     */
    public static class ReportsUpdatedEvent {
    }
}
