package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OrderResponse {

    private String orderNumber;
    private BigDecimal totalAmount;
    private BigDecimal deliveryCharge;
    private BigDecimal finalAmount;

    private BigDecimal discount;
    private String couponCode;

    private BigDecimal cancellationCharge;
    private BigDecimal refundAmount;

    private OrderStatus orderStatus;
    private PaymentStatus paymentStatus;

    private String paymentMethod;
    private String transactionId;

    private String deliveryAddress;
    private String returnReason;
    private LocalDateTime createdAt;
    private LocalDateTime deliveredAt;
    private LocalDateTime returnWindowEndsAt;
    private boolean returnEligible;

    private LocalDateTime pickupScheduledAt;
    private LocalDateTime qcCheckedAt;
    private String qcNotes;
    private String qcCheckedBy;

    // 4-digit delivery OTP shown ONLY to customer while OUT_FOR_DELIVERY
    private String deliveryOtp;

    // Customer's rating of the delivery partner (1–5)
    private Integer deliveryRating;
    private String deliveryRatingComment;
    private LocalDateTime deliveryRatedAt;

    // Assigned delivery partner details & live GPS (visible during OUT_FOR_DELIVERY & return flow)
    private DeliveryPartnerSummaryDto deliveryPartner;

    private List<OrderItemResponse> items;
}
