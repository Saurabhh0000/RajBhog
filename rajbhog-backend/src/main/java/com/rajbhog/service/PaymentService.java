package com.rajbhog.service;

import com.rajbhog.dto.request.CreatePaymentRequest;
import com.rajbhog.dto.request.InitiateRazorpayRequest;
import com.rajbhog.dto.request.VerifyAndPlaceOrderRequest;
import com.rajbhog.dto.response.PaymentResponse;
import com.rajbhog.dto.response.PlaceOrderResponse;
import com.rajbhog.dto.response.RazorpayInitiateResponse;

public interface PaymentService {

    /**
     * Create payment for an order
     * - One order → one payment
     * - Payment starts as PENDING
     */
    PaymentResponse createPayment(
            String orderNumber,
            CreatePaymentRequest request
    );

    /**
     * Get payment details for an order
     * - Ownership-safe
     */
    PaymentResponse getPaymentByOrder(
            String orderNumber
    );

    /**
     * Admin action:
     * - Mark COD payment as PAID
     */
    void markPaymentAsPaid(
            String orderNumber
    );

    // Phase 2 (legacy order-first)
    PaymentResponse createRazorpayOrder(String orderNumber);

    void verifyRazorpayPayment(
            String razorpayOrderId,
            String razorpayPaymentId,
            String razorpaySignature
    );

    // Phase 3 (payment-first online checkout: order is NOT created until payment succeeds)
    RazorpayInitiateResponse initiateRazorpayCheckout(InitiateRazorpayRequest request);

    PlaceOrderResponse verifyAndPlaceOrder(VerifyAndPlaceOrderRequest request);
}
