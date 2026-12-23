package com.rajbhog.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateDeliveryBoyRequest {

    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 80, message = "Full name must be between 2 and 80 characters")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    private String email;

    @Pattern(regexp = "^$|^[6-9][0-9]{9}$", message = "Enter a valid 10-digit Indian mobile number")
    private String phone;
    private String vehicleType;
    @Pattern(regexp = "^$|^[A-Za-z]{2}[\\s-]?[0-9]{1,2}[\\s-]?[A-Za-z]{0,3}[\\s-]?[0-9]{1,4}$", message = "Enter a valid vehicle number (e.g. BR-24-AB-1234)")
    private String vehicleNumber;
    @Pattern(regexp = "^$|^[A-Za-z0-9\\s-]{8,20}$", message = "Enter a valid driving license number")
    private String drivingLicenseNumber;
    @DecimalMin(value = "0.0", message = "Monthly salary cannot be negative")
    private BigDecimal monthlySalary;
    @DecimalMin(value = "0.0", message = "Per-delivery incentive cannot be negative")
    private BigDecimal perDeliveryIncentive;
}
