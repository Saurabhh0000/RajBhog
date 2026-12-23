package com.rajbhog.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateDeliveryBoyRequest {

    @NotBlank(message = "Full name is required")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    private String email;

    private String phone;
    private String vehicleType;
    private String vehicleNumber;
    private String drivingLicenseNumber;
    private BigDecimal monthlySalary;
    private BigDecimal perDeliveryIncentive;
}
