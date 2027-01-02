package com.schoolcrm.finance;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.schoolcrm.finance.controller.DaycareAttendanceRecordController;
import com.schoolcrm.finance.service.DaycareAttendanceRecordService;
import com.schoolcrm.finance.service.ReportEventPublisher;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Regression: POST /api/daycare/attendance used to fail with 500 (Jackson 2 JsonNode body under Jackson 3). */
class DaycareAttendanceControllerTest {

    private final ObjectMapper mapper = new ObjectMapper();
    private final DaycareAttendanceRecordService service = mock(DaycareAttendanceRecordService.class);
    private final DaycareAttendanceRecordController controller =
            new DaycareAttendanceRecordController(service, mock(ReportEventPublisher.class), mapper);

    @Test
    void checkInBodyIsParsedAndSavedRecordReturnedAsJson() throws Exception {
        when(service.createOrReplace(eq("rec-1"), any(JsonNode.class)))
                .thenAnswer(inv -> inv.getArgument(1));

        ResponseEntity<String> response =
                controller.save("{\"id\":\"rec-1\",\"studentId\":5,\"date\":\"2027-01-02\",\"checkIn\":\"09:00\"}");

        assertThat(response.getStatusCode().value()).isEqualTo(201);
        JsonNode body = mapper.readTree(response.getBody());
        assertThat(body.get("studentId").asLong()).isEqualTo(5);
        assertThat(body.get("checkIn").asText()).isEqualTo("09:00");
    }

    @Test
    void listIsReturnedAsJsonArray() throws Exception {
        when(service.findAll(null)).thenReturn(List.of(mapper.readTree("{\"id\":\"a\"}")));
        assertThat(mapper.readTree(controller.getAll(null)).isArray()).isTrue();
    }

    @Test
    void invalidJsonIsBadRequestNotServerError() {
        assertThatThrownBy(() -> controller.save("not json"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("400");
    }
}
