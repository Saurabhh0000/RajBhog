package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryBoyResponse {

    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private boolean active;
    private boolean onDuty;
    private LocalDateTime createdAt;

    private String vehicleType;
    private String vehicleNumber;
    private String drivingLicenseNumber;

    private String emergencyContactName;
    private String emergencyContactPhone;

    private BigDecimal monthlySalary;
    private BigDecimal perDeliveryIncentive;
    private BigDecimal totalPaidAllTime;
    private BigDecimal paidThisMonth;
    private long deliveredThisMonth;
    private BigDecimal estimatedMonthlyDue;

    private String bankAccountHolder;
    private String bankName;
    private String bankAccountNumber;
    private String bankIfsc;
    private String upiId;

    private Double currentLatitude;
    private Double currentLongitude;
    private LocalDateTime lastLocationAt;

    private long activeDeliveries;
    private long completedDeliveries;
    private long pendingPickups;
    private long qcCompleted;

    // Rating & 8-hour Attendance metrics + Salary Hike Recommendation
    private Double averageRating;
    private long ratingCount;
    private long fullDaysThisMonth;
    private long halfDaysThisMonth;
    private long absentDaysThisMonth;
    private Double attendancePercent;
    private int recommendedHikePercent;
    private BigDecimal recommendedNewSalary;
    private String hikeTierLabel;
}
