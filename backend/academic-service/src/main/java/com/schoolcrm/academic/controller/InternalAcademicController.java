package com.schoolcrm.academic.controller;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import com.schoolcrm.academic.entity.Attendance;
import com.schoolcrm.academic.entity.Enquiry;
import com.schoolcrm.academic.entity.EnquiryFollowUpHistory;
import com.schoolcrm.academic.entity.Student;
import com.schoolcrm.academic.repository.AttendanceRepository;
import com.schoolcrm.academic.repository.EnquiryFollowUpHistoryRepository;
import com.schoolcrm.academic.repository.EnquiryRepository;
import com.schoolcrm.academic.repository.StudentRepository;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/academic")
public class InternalAcademicController {

    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    private final StudentRepository studentRepository;
    private final AttendanceRepository attendanceRepository;
    private final EnquiryRepository enquiryRepository;
    private final EnquiryFollowUpHistoryRepository followUpHistoryRepository;

    public InternalAcademicController(
            StudentRepository studentRepository,
            AttendanceRepository attendanceRepository,
            EnquiryRepository enquiryRepository,
            EnquiryFollowUpHistoryRepository followUpHistoryRepository) {
        this.studentRepository = studentRepository;
        this.attendanceRepository = attendanceRepository;
        this.enquiryRepository = enquiryRepository;
        this.followUpHistoryRepository = followUpHistoryRepository;
    }

    @GetMapping("/students/{id}/exists")
    public Map<String, Boolean> studentExists(@PathVariable Long id) {
        return Map.of("exists", studentRepository.existsById(id));
    }

    @GetMapping("/metrics")
    public Map<String, Object> metrics() {
        LocalDate today = LocalDate.now(APP_ZONE);
        YearMonth currentMonth = YearMonth.from(today);
        LocalDate monthStart = currentMonth.atDay(1);
        LocalDate nextMonthStart = currentMonth.plusMonths(1).atDay(1);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("date", today);
        data.put("totalStudents", studentRepository.countByStatusIgnoreCase("Active"));
        data.put("newEnquiries", enquiryRepository.countMonthlyEnquiries(monthStart, nextMonthStart));
        data.put("totalAdmissions", studentRepository.countAdmissions(monthStart, nextMonthStart));
        data.put("todayPresent", attendanceRepository.countTodayPresentOrLate(today));
        data.put("totalAttendance", attendanceRepository.countTodayAttendance(today));
        data.put("followUpsDue", enquiryRepository.countOpenFollowUpsDue(today));
        return data;
    }

    @GetMapping("/reports/attendance")
    public Map<String, Object> attendanceByDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        List<Attendance> records = attendanceRepository.findByAttendanceDate(date);
        Map<String, Long> statusCounts = records.stream()
                .filter(a -> a.getStatus() != null)
                .collect(Collectors.groupingBy(
                        a -> a.getStatus().trim().toUpperCase(Locale.ROOT),
                        LinkedHashMap::new,
                        Collectors.counting()));
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("date", date);
        report.put("totalRecords", records.size());
        report.put("statusCounts", statusCounts);
        report.put("attendance", records);
        return report;
    }

    @GetMapping("/reports/attendance/summary")
    public Map<String, Object> attendanceSummary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        List<Attendance> records = attendanceRepository.findByAttendanceDateBetween(startDate, endDate);
        Map<String, Long> statusCounts = new LinkedHashMap<>();
        for (Attendance record : records) {
            String status = record.getStatus() == null || record.getStatus().isBlank()
                    ? "UNKNOWN"
                    : record.getStatus().trim().toUpperCase(Locale.ROOT);
            statusCounts.merge(status, 1L, Long::sum);
        }
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("totalRecords", records.size());
        report.put("statusCounts", statusCounts);
        return report;
    }

    @GetMapping("/reports/admissions")
    public Map<String, Object> admissions(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        List<Student> students = studentRepository.findByJoiningDateBetweenOrderByJoiningDateDesc(startDate, endDate);
        Map<String, Long> classCounts = students.stream()
                .collect(Collectors.groupingBy(
                        s -> s.getClassName() == null || s.getClassName().isBlank() ? "UNASSIGNED" : s.getClassName().trim(),
                        LinkedHashMap::new,
                        Collectors.counting()));
        Map<String, Long> statusCounts = students.stream()
                .collect(Collectors.groupingBy(
                        s -> s.getStatus() == null || s.getStatus().isBlank() ? "UNKNOWN" : s.getStatus().trim().toUpperCase(Locale.ROOT),
                        LinkedHashMap::new,
                        Collectors.counting()));
        List<Map<String, Object>> admissionRows = students.stream().map(student -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", student.getId());
            row.put("studentName", student.getStudentName());
            row.put("admissionNumber", student.getAdmissionNumber());
            row.put("className", student.getClassName());
            row.put("joiningDate", student.getJoiningDate());
            row.put("status", student.getStatus());
            return row;
        }).toList();
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("admissionCount", students.size());
        report.put("classCounts", classCounts);
        report.put("statusCounts", statusCounts);
        report.put("students", admissionRows);
        return report;
    }

    @GetMapping("/reports/enquiries/sources")
    public Map<String, Object> enquirySources(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        List<Enquiry> enquiries = enquiryRepository.findByEnquiryDateBetweenOrderByEnquiryDateDesc(startDate, endDate);
        Map<String, Long> sourceCounts = enquiries.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getSource() == null || e.getSource().isBlank() ? "UNSPECIFIED" : e.getSource().trim(),
                        LinkedHashMap::new,
                        Collectors.counting()));
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("enquiryCount", enquiries.size());
        report.put("sourceCounts", sourceCounts);
        return report;
    }

    @GetMapping("/reports/enquiries/stages")
    public Map<String, Object> enquiryStages(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        List<Enquiry> enquiries = enquiryRepository.findByEnquiryDateBetweenOrderByEnquiryDateDesc(startDate, endDate);
        Map<String, Long> stageCounts = enquiries.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getStage() == null || e.getStage().isBlank() ? "UNSPECIFIED" : e.getStage().trim(),
                        LinkedHashMap::new,
                        Collectors.counting()));
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("enquiryCount", enquiries.size());
        report.put("stageCounts", stageCounts);
        return report;
    }

    @GetMapping("/reports/enquiries/follow-ups")
    public Map<String, Object> followUps(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        validateDates(startDate, endDate);
        List<Enquiry> followUps = enquiryRepository
                .findByNextFollowUpDateBetweenAndFollowUpDoneFalseOrderByNextFollowUpDateAsc(startDate, endDate);
        List<EnquiryFollowUpHistory> history = followUpHistoryRepository
                .findByEventAtGreaterThanEqualAndEventAtLessThanOrderByEventAtDesc(
                        startDate.atStartOfDay(), endDate.plusDays(1).atStartOfDay());

        List<Map<String, Object>> followUpRows = followUps.stream().map(e -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", e.getId());
            row.put("child", e.getChildName());
            row.put("parent", e.getParentName());
            row.put("phone", e.getPhone());
            row.put("stage", e.getStage());
            row.put("nextFollowUp", e.getNextFollowUpDate());
            row.put("followUpDone", e.isFollowUpDone());
            return row;
        }).toList();
        List<Map<String, Object>> historyRows = history.stream().map(ev -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", ev.getId());
            row.put("eventType", ev.getEventType());
            row.put("eventAt", ev.getEventAt());
            row.put("scheduledDate", ev.getScheduledDate());
            row.put("childName", ev.getChildName());
            row.put("parentName", ev.getParentName());
            row.put("stage", ev.getStage());
            return row;
        }).toList();

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("startDate", startDate);
        report.put("endDate", endDate);
        report.put("pendingFollowUpCount", followUps.size());
        report.put("followUps", followUpRows);
        report.put("historyCount", history.size());
        report.put("history", historyRows);
        return report;
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null || startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("Valid start and end dates are required");
        }
    }
}
