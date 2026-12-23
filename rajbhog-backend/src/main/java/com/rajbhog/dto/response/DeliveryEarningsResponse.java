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

    // Rating, 8h Attendance & Salary Hike Eligibility
    private Double averageRating;
    private long ratingCount;
    private long fullDaysThisMonth;
    private long halfDaysThisMonth;
    private long absentDaysThisMonth;
    private Double attendancePercent;
    private int recommendedHikePercent;
    private String hikeTierLabel;

    private List<DeliveryPayoutResponse> payouts;
}
