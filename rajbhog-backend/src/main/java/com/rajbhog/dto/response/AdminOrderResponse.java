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
public class AdminOrderResponse {

    private String orderNumber;
    private String customerName;
    private String customerEmail;
    private String customerPhone;

    private BigDecimal totalAmount;
    private BigDecimal deliveryCharge;
    private BigDecimal discount;
    private String couponCode;
    private BigDecimal finalAmount;

    private BigDecimal cancellationCharge;
    private BigDecimal refundAmount;

    private OrderStatus orderStatus;
    private PaymentStatus paymentStatus;
    private PaymentMethod paymentMethod;
    private String transactionId;

    private String deliveryAddress;
    private String returnReason;
    private LocalDateTime createdAt;
    private LocalDateTime deliveredAt;
    private LocalDateTime pickupScheduledAt;
    private LocalDateTime qcCheckedAt;
    private String qcNotes;
    private String qcCheckedBy;

    private Long deliveryBoyId;
    private String deliveryBoyName;
    private String deliveryBoyEmail;
    private String deliveryBoyPhone;
    private LocalDateTime assignedAt;

    private List<OrderItemResponse> items;
}
