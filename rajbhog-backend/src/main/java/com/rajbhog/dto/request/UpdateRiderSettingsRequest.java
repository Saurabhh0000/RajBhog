package com.rajbhog.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateRiderSettingsRequest {
    private String fullName;
    private String phone;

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
}
