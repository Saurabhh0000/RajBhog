package com.rajbhog.dto.response;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryDashboardResponse {

    private String riderName;
    private String riderEmail;
    private String riderPhone;

    private long totalAssigned;
    private long toDeliver;
    private long outForDelivery;
    private long deliveredToday;
    private long totalDelivered;

    private long pendingPickups;
    private long pickedUpForQc;
    private long qcPassed;
    private long qcFailed;

    private BigDecimal codPendingAmount;
    private BigDecimal codCollectedToday;
}
