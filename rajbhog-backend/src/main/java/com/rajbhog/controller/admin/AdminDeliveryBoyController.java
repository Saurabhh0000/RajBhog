package com.rajbhog.controller.admin;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.ApplySalaryHikeRequest;
import com.rajbhog.dto.request.AssignDeliveryBoyRequest;
import com.rajbhog.dto.request.CreateDeliveryBoyRequest;
import com.rajbhog.dto.request.MarkAttendanceRequest;
import com.rajbhog.dto.request.RecordDeliveryPayoutRequest;
import com.rajbhog.dto.request.UpdateDeliveryBoyRequest;
import com.rajbhog.dto.response.DeliveryAttendanceResponse;
import com.rajbhog.dto.response.DeliveryBoyResponse;
import com.rajbhog.dto.response.DeliveryPayoutResponse;
import com.rajbhog.dto.response.MonthEndPayrollStatusResponse;
import com.rajbhog.service.AdminDeliveryBoyService;
import com.rajbhog.service.MonthEndPayrollService;
import org.springframework.security.core.Authentication;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/delivery-boys")
@RequiredArgsConstructor
public class AdminDeliveryBoyController {

    private final AdminDeliveryBoyService adminDeliveryBoyService;
    private final MonthEndPayrollService monthEndPayrollService;

    @GetMapping
    public ResponseEntity<List<DeliveryBoyResponse>> getAll() {
        return ResponseEntity.ok(adminDeliveryBoyService.getAllDeliveryBoys());
    }

    @PostMapping
    public ResponseEntity<DeliveryBoyResponse> create(
            @Validated @RequestBody CreateDeliveryBoyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminDeliveryBoyService.createDeliveryBoy(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DeliveryBoyResponse> update(
            @PathVariable Long id,
            @Validated @RequestBody UpdateDeliveryBoyRequest request) {
        return ResponseEntity.ok(adminDeliveryBoyService.updateDeliveryBoy(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<DeliveryBoyResponse> updateStatus(
            @PathVariable Long id,
            @RequestParam boolean active) {
        return ResponseEntity.ok(adminDeliveryBoyService.updateActiveStatus(id, active));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        adminDeliveryBoyService.deleteDeliveryBoy(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/orders/{orderNumber}/assign")
    public ResponseEntity<Void> assignOrder(
            @PathVariable String orderNumber,
            @RequestBody AssignDeliveryBoyRequest request) {
        adminDeliveryBoyService.assignOrder(orderNumber, request.getDeliveryBoyId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/payouts")
    public ResponseEntity<List<DeliveryPayoutResponse>> getAllPayouts() {
        return ResponseEntity.ok(adminDeliveryBoyService.getAllPayouts());
    }

    @GetMapping("/payroll/month-end")
    public ResponseEntity<MonthEndPayrollStatusResponse> getMonthEndPayrollStatus() {
        return ResponseEntity.ok(monthEndPayrollService.getCurrentMonthPayrollStatus());
    }

    @PostMapping("/payroll/month-end/approve")
    public ResponseEntity<MonthEndPayrollStatusResponse> approveMonthEndPayroll(Authentication auth) {
        String adminEmail = auth != null ? auth.getName() : "Store Admin";
        return ResponseEntity.ok(monthEndPayrollService.approveCurrentMonthPayroll(adminEmail));
    }

    @GetMapping("/{id}/payouts")
    public ResponseEntity<List<DeliveryPayoutResponse>> getRiderPayouts(@PathVariable Long id) {
        return ResponseEntity.ok(adminDeliveryBoyService.getPayoutsForRider(id));
    }

    @PostMapping("/{id}/payouts")
    public ResponseEntity<DeliveryPayoutResponse> recordPayout(
            @PathVariable Long id,
            @Validated @RequestBody RecordDeliveryPayoutRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminDeliveryBoyService.recordPayout(id, request));
    }

    @GetMapping("/attendance")
    public ResponseEntity<List<DeliveryAttendanceResponse>> getAttendance(
            @RequestParam(required = false) String month,
            @RequestParam(required = false) Long deliveryBoyId) {
        return ResponseEntity.ok(adminDeliveryBoyService.getAttendanceRecords(month, deliveryBoyId));
    }

    @GetMapping("/attendance/export/csv")
    public ResponseEntity<byte[]> exportAttendanceCsv(
            @RequestParam(required = false) String month,
            @RequestParam(required = false) Long deliveryBoyId) {
        byte[] csv = adminDeliveryBoyService.exportAttendanceCsv(month, deliveryBoyId);
        String filename = buildAttendanceExportFilename(month, deliveryBoyId, "csv");
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=" + filename)
                .contentType(org.springframework.http.MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv);
    }

    @GetMapping("/attendance/export/pdf")
    public ResponseEntity<byte[]> exportAttendancePdf(
            @RequestParam(required = false) String month,
            @RequestParam(required = false) Long deliveryBoyId) {
        byte[] pdf = adminDeliveryBoyService.exportAttendancePdf(month, deliveryBoyId);
        String filename = buildAttendanceExportFilename(month, deliveryBoyId, "pdf");
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=" + filename)
                .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    private String buildAttendanceExportFilename(String month, Long deliveryBoyId, String ext) {
        String m = (month != null && !month.isBlank()) ? month.trim() : "all";
        String r = (deliveryBoyId != null) ? ("rider_" + deliveryBoyId) : "all_riders";
        return "rajbhog_attendance_" + r + "_" + m + "." + ext;
    }

    @PostMapping("/{id}/attendance")
    public ResponseEntity<DeliveryAttendanceResponse> markAttendance(
            @PathVariable Long id,
            @Validated @RequestBody MarkAttendanceRequest request) {
        return ResponseEntity.ok(adminDeliveryBoyService.markAttendance(id, request));
    }

    @PostMapping("/{id}/apply-hike")
    public ResponseEntity<DeliveryBoyResponse> applyHike(
            @PathVariable Long id,
            @Validated @RequestBody ApplySalaryHikeRequest request) {
        return ResponseEntity.ok(adminDeliveryBoyService.applySalaryHike(id, request));
    }

    @GetMapping("/payouts/{payoutId}/slip")
    public ResponseEntity<byte[]> downloadSalarySlip(@PathVariable Long payoutId) {
        byte[] pdf = adminDeliveryBoyService.generateSalarySlip(payoutId);
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=salary_slip_" + payoutId + ".pdf")
                .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
