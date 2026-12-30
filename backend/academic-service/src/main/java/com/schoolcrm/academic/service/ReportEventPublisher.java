package com.schoolcrm.academic.service;

import com.schoolcrm.common.events.ReportEventClient;
import org.springframework.stereotype.Service;

@Service
public class ReportEventPublisher {

    private final ReportEventClient eventClient;

    public ReportEventPublisher(ReportEventClient eventClient) {
        this.eventClient = eventClient;
    }

    public void publish() {
        eventClient.publish();
    }
}
