package com.rajbhog.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateRiderSettingsRequest {
    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 80, message = "Full name must be between 2 and 80 characters")
    private String fullName;

    @Pattern(regexp = "^$|^[6-9][0-9]{9}$", message = "Enter a valid 10-digit Indian mobile number")
    private String phone;

    private String vehicleType;
    @Pattern(regexp = "^$|^[A-Za-z]{2}[\\s-]?[0-9]{1,2}[\\s-]?[A-Za-z]{0,3}[\\s-]?[0-9]{1,4}$", message = "Enter a valid vehicle number (e.g. BR-24-AB-1234)")
    private String vehicleNumber;
    @Pattern(regexp = "^$|^[A-Za-z0-9\\s-]{8,20}$", message = "Enter a valid driving license number")
    private String drivingLicenseNumber;

    @Size(max = 80, message = "Emergency contact name cannot exceed 80 characters")
    private String emergencyContactName;
    @Pattern(regexp = "^$|^[6-9][0-9]{9}$", message = "Enter a valid 10-digit emergency contact number")
    private String emergencyContactPhone;

    @Size(max = 100, message = "Account holder name cannot exceed 100 characters")
    private String bankAccountHolder;
    @Size(max = 100, message = "Bank name cannot exceed 100 characters")
    private String bankName;
    @Pattern(regexp = "^$|^[0-9]{9,18}$", message = "Bank account number must be 9-18 digits")
    private String bankAccountNumber;
    @Pattern(regexp = "^$|^[A-Za-z]{4}0[A-Za-z0-9]{6}$", message = "Enter a valid 11-character IFSC code (e.g. SBIN0001234)")
    private String bankIfsc;
    @Pattern(regexp = "^$|^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$", message = "Enter a valid UPI ID (e.g. name@upi)")
    private String upiId;
}
