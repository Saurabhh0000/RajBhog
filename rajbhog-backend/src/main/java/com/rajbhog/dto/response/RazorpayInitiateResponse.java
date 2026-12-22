package com.rajbhog.dto.response;

import java.math.BigDecimal;

import com.rajbhog.enums.PaymentMethod;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class RazorpayInitiateResponse {

    private String gatewayOrderId;
    private Long amount;
    private String currency;
    private BigDecimal payableAmount;
    private Boolean walletCovered;
    private PaymentMethod paymentMethod;
}
