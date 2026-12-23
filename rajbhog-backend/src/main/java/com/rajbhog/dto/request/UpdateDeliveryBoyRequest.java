package com.rajbhog.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateDeliveryBoyRequest {

    @NotBlank(message = "Full name is required")
    private String fullName;

    private String phone;
    private Boolean active;

    private String vehicleType;
    private String vehicleNumber;
    private String drivingLicenseNumber;
    private BigDecimal monthlySalary;
    private BigDecimal perDeliveryIncentive;
}
