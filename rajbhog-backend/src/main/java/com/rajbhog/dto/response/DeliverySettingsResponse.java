package com.rajbhog.dto.response;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliverySettingsResponse {
    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private boolean active;
    private boolean onDuty;

    private String vehicleType;
    private String vehicleNumber;
    private String drivingLicenseNumber;

    private String emergencyContactName;
    private String emergencyContactPhone;

    private String bankAccountHolder;
    private String bankName;
    private String bankAccountNumber;
    private String bankIfsc;
    private String upiId;

    private Double currentLatitude;
    private Double currentLongitude;
    private LocalDateTime lastLocationAt;
}
