
package com.schoolcrm.hr.service;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ReportEventPublisher {

    private final Set<SseEmitter> clients =
        ConcurrentHashMap.newKeySet();

    public SseEmitter subscribe() {

        SseEmitter emitter = new SseEmitter(0L);

        clients.add(emitter);

        emitter.onCompletion(
            () -> clients.remove(emitter)
        );

        emitter.onTimeout(
            () -> clients.remove(emitter)
        );

        emitter.onError(
            error -> clients.remove(emitter)
        );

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

    public void publish() {

        for (SseEmitter emitter : clients) {

            try {
                emitter.send(
                    SseEmitter.event()
                        .name("reports-updated")
                        .data("refresh")
                );

            } catch (IOException exception) {

                clients.remove(emitter);
                emitter.completeWithError(exception);
            }
        }
    }
}
