package com.rajbhog.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.DeliveryQcRequest;
import com.rajbhog.dto.request.UpdateRiderLocationRequest;
import com.rajbhog.dto.request.UpdateRiderSettingsRequest;
import com.rajbhog.dto.response.DeliveryAttendanceResponse;
import com.rajbhog.dto.response.DeliveryDashboardResponse;
import com.rajbhog.dto.response.DeliveryEarningsResponse;
import com.rajbhog.dto.response.DeliveryOrderResponse;
import com.rajbhog.dto.response.DeliverySettingsResponse;
import com.rajbhog.service.DeliveryService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/delivery")
@RequiredArgsConstructor
public class DeliveryController {

    private final DeliveryService deliveryService;

    @GetMapping("/dashboard")
    public ResponseEntity<DeliveryDashboardResponse> getDashboard(Authentication auth) {
        return ResponseEntity.ok(deliveryService.getDashboard(auth.getName()));
    }

    @GetMapping("/orders")
    public ResponseEntity<List<DeliveryOrderResponse>> getAssignedOrders(Authentication auth) {
        return ResponseEntity.ok(deliveryService.getAssignedOrders(auth.getName()));
    }

    @PatchMapping("/orders/{orderNumber}/start")
    public ResponseEntity<DeliveryOrderResponse> startDelivery(
            Authentication auth,
            @PathVariable String orderNumber) {
        return ResponseEntity.ok(deliveryService.startDelivery(auth.getName(), orderNumber));
    }

    @PatchMapping("/orders/{orderNumber}/collect-payment")
    public ResponseEntity<DeliveryOrderResponse> collectPayment(
            Authentication auth,
            @PathVariable String orderNumber,
            @RequestParam(defaultValue = "CASH") String mode,
            @RequestParam(required = false) String reference) {
        return ResponseEntity.ok(
                deliveryService.collectCodPayment(auth.getName(), orderNumber, mode, reference)
        );
    }

    @PatchMapping("/orders/{orderNumber}/deliver")
    public ResponseEntity<DeliveryOrderResponse> markDelivered(
            Authentication auth,
            @PathVariable String orderNumber,
            @RequestParam(defaultValue = "false") boolean codCollected,
            @RequestParam(defaultValue = "CASH") String paymentMode,
            @RequestParam(required = false) String reference,
            @RequestParam(required = false) String otp) {
        return ResponseEntity.ok(
                deliveryService.markDelivered(auth.getName(), orderNumber, codCollected, paymentMode, reference, otp)
        );
    }

    @PatchMapping("/orders/{orderNumber}/pickup")
    public ResponseEntity<DeliveryOrderResponse> markReturnPickedUp(
            Authentication auth,
            @PathVariable String orderNumber) {
        return ResponseEntity.ok(deliveryService.markReturnPickedUp(auth.getName(), orderNumber));
    }

    @PatchMapping("/orders/{orderNumber}/qc")
    public ResponseEntity<DeliveryOrderResponse> submitQualityCheck(
            Authentication auth,
            @PathVariable String orderNumber,
            @Valid @RequestBody DeliveryQcRequest request) {
        return ResponseEntity.ok(deliveryService.submitQualityCheck(auth.getName(), orderNumber, request));
    }

    @PatchMapping("/location")
    public ResponseEntity<DeliverySettingsResponse> updateLocation(
            Authentication auth,
            @Valid @RequestBody UpdateRiderLocationRequest request) {
        return ResponseEntity.ok(deliveryService.updateLocation(auth.getName(), request));
    }

    @PatchMapping("/duty")
    public ResponseEntity<DeliverySettingsResponse> updateDutyStatus(
            Authentication auth,
            @RequestParam boolean onDuty) {
        return ResponseEntity.ok(deliveryService.updateDutyStatus(auth.getName(), onDuty));
    }

    @GetMapping("/settings")
    public ResponseEntity<DeliverySettingsResponse> getSettings(Authentication auth) {
        return ResponseEntity.ok(deliveryService.getSettings(auth.getName()));
    }

    @PutMapping("/settings")
    public ResponseEntity<DeliverySettingsResponse> updateSettings(
            Authentication auth,
            @Valid @RequestBody UpdateRiderSettingsRequest request) {
        return ResponseEntity.ok(deliveryService.updateSettings(auth.getName(), request));
    }

    @GetMapping("/earnings")
    public ResponseEntity<DeliveryEarningsResponse> getEarnings(Authentication auth) {
        return ResponseEntity.ok(deliveryService.getEarnings(auth.getName()));
    }

    @GetMapping("/attendance")
    public ResponseEntity<List<DeliveryAttendanceResponse>> getAttendance(Authentication auth) {
        return ResponseEntity.ok(deliveryService.getMyAttendance(auth.getName()));
    }

    @org.springframework.web.bind.annotation.PostMapping("/attendance/check-in")
    public ResponseEntity<DeliveryAttendanceResponse> checkIn(Authentication auth) {
        return ResponseEntity.ok(deliveryService.checkIn(auth.getName()));
    }

    @org.springframework.web.bind.annotation.PostMapping("/attendance/check-out")
    public ResponseEntity<DeliveryAttendanceResponse> checkOut(Authentication auth) {
        return ResponseEntity.ok(deliveryService.checkOut(auth.getName()));
    }

    @GetMapping("/payouts/{payoutId}/slip")
    public ResponseEntity<byte[]> downloadMySalarySlip(
            Authentication auth,
            @PathVariable Long payoutId) {
        byte[] pdf = deliveryService.generateMySalarySlip(auth.getName(), payoutId);
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=salary_slip_" + payoutId + ".pdf")
                .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
