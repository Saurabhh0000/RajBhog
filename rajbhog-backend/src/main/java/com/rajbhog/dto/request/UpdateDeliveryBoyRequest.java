package com.rajbhog.dto.request;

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
}
