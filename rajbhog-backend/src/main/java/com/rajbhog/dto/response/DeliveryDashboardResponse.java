package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryDashboardResponse {

    private String riderName;
    private String riderEmail;
    private String riderPhone;
    private boolean onDuty;

    private String vehicleType;
    private String vehicleNumber;

    private Double currentLatitude;
    private Double currentLongitude;
    private LocalDateTime lastLocationAt;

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

    private BigDecimal monthlySalary;
    private BigDecimal perDeliveryIncentive;
    private BigDecimal earningsThisMonth;
    private BigDecimal paidThisMonth;
}
