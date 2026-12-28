package com.schoolcrm.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.schoolcrm.entity.DaycareAttendanceRecord;
import com.schoolcrm.repository.DaycareAttendanceRecordRepository;
import com.schoolcrm.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class DaycareAttendanceRecordService {
    private final DaycareAttendanceRecordRepository repository;
    private final StudentRepository students;
    private final ObjectMapper mapper;

    public DaycareAttendanceRecordService(
            DaycareAttendanceRecordRepository repository,
            StudentRepository students,
            ObjectMapper mapper) {
        this.repository = repository;
        this.students = students;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<JsonNode> findAll(LocalDate date) {
        List<DaycareAttendanceRecord> rows = date == null
                ? repository.findAllByOrderByAttendanceDateDesc()
                : repository.findByAttendanceDateOrderByIdAsc(date);
        return rows.stream().map(this::toJson).toList();
    }

    public JsonNode createOrReplace(String id, JsonNode payload) {
        if (id == null || id.isBlank() || id.length() > 80 || payload == null || !payload.isObject()) {
            throw new IllegalArgumentException("A valid attendance id and object payload are required");
        }
        String payloadId = text(payload, "id");
        if (!id.equals(payloadId)) {
            throw new IllegalArgumentException("Payload id does not match the request id");
        }

        Long studentId;
        LocalDate date;
        try {
            studentId = Long.valueOf(text(payload, "studentId"));
            date = LocalDate.parse(text(payload, "date"));
        } catch (Exception ex) {
            throw new IllegalArgumentException("A valid numeric studentId and YYYY-MM-DD date are required");
        }
        if (!students.existsById(studentId)) {
            throw new IllegalArgumentException("Student not found");
        }
        boolean billingOnly = payload.hasNonNull("billingDetails");
        if (text(payload, "checkIn").isBlank() && !billingOnly) {
            throw new IllegalArgumentException("Check-in time is required for an attendance session");
        }

        try {
            String serialized = mapper.writeValueAsString(payload);
            DaycareAttendanceRecord record = repository.findById(id)
                    .orElseGet(() -> new DaycareAttendanceRecord(id, studentId, date, serialized));
            record.setStudentId(studentId);
            record.setAttendanceDate(date);
            record.setPayload(serialized);
            return toJson(repository.save(record));
        } catch (Exception ex) {
            if (ex instanceof IllegalArgumentException iae) throw iae;
            throw new IllegalStateException("Unable to persist daycare attendance", ex);
        }
    }

    public void delete(String id) {
        if (!repository.existsById(id)) throw new IllegalArgumentException("Daycare attendance record not found");
        repository.deleteById(id);
    }

    private String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() ? "" : value.asText("");
    }

    private JsonNode toJson(DaycareAttendanceRecord record) {
        try {
            return mapper.readTree(record.getPayload());
        } catch (Exception ex) {
            throw new IllegalStateException("Stored daycare attendance payload is invalid", ex);
        }
    }
}
