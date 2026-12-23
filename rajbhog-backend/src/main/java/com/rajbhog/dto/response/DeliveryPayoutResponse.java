package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryPayoutResponse {
    private Long id;
    private Long deliveryBoyId;
    private String deliveryBoyName;
    private BigDecimal amount;
    private String payoutType;
    private String paymentMethod;
    private String periodLabel;
    private String transactionRef;
    private String notes;
    private String paidBy;
    private LocalDateTime paidAt;
}
