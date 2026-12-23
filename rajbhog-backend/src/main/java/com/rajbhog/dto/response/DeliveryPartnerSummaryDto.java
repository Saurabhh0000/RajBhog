package com.rajbhog.dto.response;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryPartnerSummaryDto {
    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private boolean onDuty;
    private String vehicleType;
    private String vehicleNumber;
    private long completedDeliveries;
    private Double averageRating;
    private long ratingCount;

    private Double currentLatitude;
    private Double currentLongitude;
    private LocalDateTime lastLocationAt;
    private LocalDateTime assignedAt;
}
