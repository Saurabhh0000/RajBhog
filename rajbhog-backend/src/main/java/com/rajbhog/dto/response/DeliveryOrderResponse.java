package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentMethod;
import com.rajbhog.enums.PaymentStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryOrderResponse {

    private String orderNumber;
    private String customerName;
    private String customerPhone;
    private String deliveryAddress;

    private OrderStatus orderStatus;
    private PaymentMethod paymentMethod;
    private PaymentStatus paymentStatus;

    private BigDecimal finalAmount;
    private BigDecimal codAmountToCollect;
    private BigDecimal refundAmount;

    private String returnReason;
    private String qcNotes;
    private String qcCheckedBy;

    // Indicates whether a 4-digit customer OTP is required (NEVER sends actual OTP to rider!)
    private boolean deliveryOtpRequired;
    private Integer deliveryRating;
    private String deliveryRatingComment;

    private LocalDateTime createdAt;
    private LocalDateTime assignedAt;
    private LocalDateTime deliveredAt;
    private LocalDateTime pickupScheduledAt;
    private LocalDateTime qcCheckedAt;

    private List<OrderItemResponse> items;
}
