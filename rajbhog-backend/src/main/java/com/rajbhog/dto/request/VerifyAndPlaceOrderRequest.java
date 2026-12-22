package com.rajbhog.dto.request;

import com.rajbhog.enums.PaymentMethod;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VerifyAndPlaceOrderRequest {

    @NotBlank(message = "Razorpay order ID is required")
    private String razorpayOrderId;

    @NotBlank(message = "Razorpay payment ID is required")
    private String razorpayPaymentId;

    @NotBlank(message = "Razorpay signature is required")
    private String razorpaySignature;

    private String couponCode;

    private Boolean useWallet = false;

    @NotNull(message = "Payment method is required")
    private PaymentMethod paymentMethod;
}
