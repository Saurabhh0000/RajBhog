package com.rajbhog.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.DeliveryQcRequest;
import com.rajbhog.dto.response.DeliveryDashboardResponse;
import com.rajbhog.dto.response.DeliveryOrderResponse;
import com.rajbhog.service.DeliveryService;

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

    @PatchMapping("/orders/{orderNumber}/deliver")
    public ResponseEntity<DeliveryOrderResponse> markDelivered(
            Authentication auth,
            @PathVariable String orderNumber,
            @RequestParam(defaultValue = "false") boolean codCollected) {
        return ResponseEntity.ok(deliveryService.markDelivered(auth.getName(), orderNumber, codCollected));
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
            @RequestBody DeliveryQcRequest request) {
        return ResponseEntity.ok(deliveryService.submitQualityCheck(auth.getName(), orderNumber, request));
    }
}
