package com.schoolcrm.hr.service;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.schoolcrm.common.exception.PayslipConflictException;
import com.schoolcrm.common.exception.StaffNotFoundException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PayslipService {
    public record StaffSnapshot(String id, String employeeId, String name, String role, String department, String joined) {}
    public record SalaryParts(BigDecimal basic, BigDecimal allowances, BigDecimal bonus,
                              BigDecimal attendanceDeduction, BigDecimal leaveDeduction,
                              BigDecimal otherDeduction, BigDecimal advance) {}
    public record Snapshot(String month, String paymentDate, String paymentMode, StaffSnapshot staff,
                           SalaryParts salary, BigDecimal gross, BigDecimal totalDeductions, BigDecimal net) {}
    public record CreateRequest(Snapshot snapshot, int existingRevision, String reason) {}
    public record Payslip(String id, String staff_id, String month, int revision, Snapshot snapshot,
                          String correction_reason, Instant created_at) {}

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public PayslipService(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    public List<Payslip> list(long staffId) {
        if (staffId <= 0) throw new IllegalArgumentException("Invalid staff ID");
        return jdbc.query("""
                SELECT id, staff_id, month, revision, snapshot::text AS snapshot, correction_reason, created_at
                FROM crm_staff_payslips WHERE staff_id = ? ORDER BY month DESC, revision DESC
                """, (row, index) -> new Payslip(
                row.getString("id"), String.valueOf(row.getLong("staff_id")), row.getString("month"),
                row.getInt("revision"), readSnapshot(row.getString("snapshot")),
                row.getString("correction_reason"), row.getTimestamp("created_at").toInstant()), staffId);
    }

    @Transactional
    public Payslip create(long staffId, String owner, CreateRequest request) {
        validate(staffId, request);
        List<Long> staff = jdbc.query("SELECT id FROM crm_staff WHERE id = ? FOR UPDATE",
                (row, index) -> row.getLong(1), staffId);
        if (staff.isEmpty()) throw new StaffNotFoundException(staffId);
        Integer latest = jdbc.queryForObject("""
                SELECT COALESCE(MAX(revision), 0) FROM crm_staff_payslips WHERE staff_id = ? AND month = ?
                """, Integer.class, staffId, request.snapshot().month());
        if (latest == null || latest != request.existingRevision()) throw new PayslipConflictException();
        String reason = request.reason() == null ? "" : request.reason().trim();
        if (latest > 0 && reason.length() < 3) throw new IllegalArgumentException("Correction reason is required");

        UUID id = UUID.randomUUID();
        Instant now = Instant.now();
        int revision = latest + 1;
        jdbc.update("""
                INSERT INTO crm_staff_payslips
                    (id, staff_id, month, revision, snapshot, correction_reason, created_by, created_at)
                VALUES (?, ?, ?, ?, CAST(? AS JSONB), ?, ?, ?)
                """, id, staffId, request.snapshot().month(), revision, writeSnapshot(request.snapshot()),
                reason, owner, Timestamp.from(now));
        return new Payslip(id.toString(), String.valueOf(staffId), request.snapshot().month(),
                revision, request.snapshot(), reason, now);
    }

    private void validate(long staffId, CreateRequest request) {
        if (staffId <= 0 || request == null || request.snapshot() == null
                || request.existingRevision() < 0) throw new IllegalArgumentException("Invalid payslip");
        Snapshot snapshot = request.snapshot();
        if (snapshot.staff() == null || !String.valueOf(staffId).equals(snapshot.staff().id())
                || snapshot.staff().name() == null || snapshot.staff().name().isBlank()
                || snapshot.paymentMode() == null || snapshot.paymentMode().isBlank()
                || snapshot.salary() == null) throw new IllegalArgumentException("Invalid payslip details");
        try {
            if (snapshot.month() == null || !snapshot.month().matches("\\d{4}-\\d{2}")) {
                throw new IllegalArgumentException("Invalid payslip month");
            }
            YearMonth.parse(snapshot.month());
            if (snapshot.paymentDate() == null) throw new IllegalArgumentException("Invalid payment date");
            if (!snapshot.paymentDate().isBlank()) LocalDate.parse(snapshot.paymentDate());
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException("Invalid payslip date", exception);
        }
        SalaryParts salary = snapshot.salary();
        List<BigDecimal> values = java.util.Arrays.asList(salary.basic(), salary.allowances(), salary.bonus(),
                salary.attendanceDeduction(), salary.leaveDeduction(), salary.otherDeduction(), salary.advance());
        if (values.stream().anyMatch(value -> value == null || value.signum() < 0)) {
            throw new IllegalArgumentException("Invalid salary amount");
        }
        BigDecimal gross = salary.basic().add(salary.allowances()).add(salary.bonus());
        BigDecimal deductions = salary.attendanceDeduction().add(salary.leaveDeduction())
                .add(salary.otherDeduction()).add(salary.advance());
        BigDecimal net = gross.subtract(deductions);
        if (net.signum() < 0 || snapshot.gross() == null || snapshot.totalDeductions() == null
                || snapshot.net() == null || gross.compareTo(snapshot.gross()) != 0
                || deductions.compareTo(snapshot.totalDeductions()) != 0
                || net.compareTo(snapshot.net()) != 0) throw new IllegalArgumentException("Invalid salary totals");
    }

    private String writeSnapshot(Snapshot snapshot) {
        try {
            return mapper.writeValueAsString(snapshot);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Could not serialize payslip", exception);
        }
    }

    private Snapshot readSnapshot(String value) {
        try {
            return mapper.readValue(value, Snapshot.class);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Could not read payslip", exception);
        }
    }
}
