package com.rajbhog.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.CreatePaymentRequest;
import com.rajbhog.dto.request.InitiateRazorpayRequest;
import com.rajbhog.dto.request.VerifyAndPlaceOrderRequest;
import com.rajbhog.dto.response.PaymentResponse;
import com.rajbhog.dto.response.PlaceOrderResponse;
import com.rajbhog.dto.response.RazorpayInitiateResponse;
import com.rajbhog.service.PaymentService;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@Tag(name = "Payments")
public class PaymentController {

    private final PaymentService paymentService;

    // Phase 1
    @PostMapping("/{orderNumber}")
    public ResponseEntity<PaymentResponse> createPayment(
            @PathVariable String orderNumber,
            @Valid @RequestBody CreatePaymentRequest request) {

        return ResponseEntity.ok(
                paymentService.createPayment(orderNumber, request)
        );
    }

    @GetMapping("/{orderNumber}")
    public ResponseEntity<PaymentResponse> getPayment(
            @PathVariable String orderNumber) {

        return ResponseEntity.ok(
                paymentService.getPaymentByOrder(orderNumber)
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{orderNumber}/mark-paid")
    public ResponseEntity<Void> markPaid(@PathVariable String orderNumber) {
        paymentService.markPaymentAsPaid(orderNumber);
        return ResponseEntity.noContent().build();
    }

    // Phase 2
    @PostMapping("/{orderNumber}/razorpay")
    public ResponseEntity<PaymentResponse> createRazorpayOrder(
            @PathVariable String orderNumber) {

        return ResponseEntity.ok(
                paymentService.createRazorpayOrder(orderNumber)
        );
    }

    @PostMapping("/razorpay/verify")
    public ResponseEntity<Void> verifyRazorpay(
            @RequestParam String razorpayOrderId,
            @RequestParam String razorpayPaymentId,
            @RequestParam String razorpaySignature) {

        paymentService.verifyRazorpayPayment(
                razorpayOrderId,
                razorpayPaymentId,
                razorpaySignature
        );
        return ResponseEntity.noContent().build();
    }

    // Phase 3 — Payment-first online checkout (no order created until payment verified)
    @PostMapping("/razorpay/initiate")
    public ResponseEntity<RazorpayInitiateResponse> initiateRazorpay(
            @Valid @RequestBody InitiateRazorpayRequest request) {

        return ResponseEntity.ok(
                paymentService.initiateRazorpayCheckout(request)
        );
    }

    @PostMapping("/razorpay/verify-and-place")
    public ResponseEntity<PlaceOrderResponse> verifyAndPlace(
            @Valid @RequestBody VerifyAndPlaceOrderRequest request) {

        return ResponseEntity.ok(
                paymentService.verifyAndPlaceOrder(request)
        );
    }
}
