package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.util.List;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryEarningsResponse {
    private BigDecimal monthlySalary;
    private BigDecimal perDeliveryIncentive;

    private String currentPeriod;
    private long deliveredThisMonth;
    private long totalDelivered;

    private BigDecimal estimatedIncentiveThisMonth;
    private BigDecimal totalEarningsThisMonth;
    private BigDecimal paidThisMonth;
    private BigDecimal pendingThisMonth;
    private BigDecimal totalPaidAllTime;

    private String bankAccountHolder;
    private String bankName;
    private String bankAccountNumber;
    private String bankIfsc;
    private String upiId;

    private List<DeliveryPayoutResponse> payouts;
}
