package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentMethod;
import com.rajbhog.enums.PaymentStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminPaymentResponse {

    private String orderNumber;

    private String customerName;
    private String customerEmail;
    private String customerPhone;
    private OrderStatus orderStatus;

    private PaymentMethod paymentMethod;
    private PaymentStatus paymentStatus;

    private BigDecimal amount;
    private BigDecimal refundAmount;

    private String transactionId; // Razorpay / UPI ref

    private LocalDateTime createdAt;
}
