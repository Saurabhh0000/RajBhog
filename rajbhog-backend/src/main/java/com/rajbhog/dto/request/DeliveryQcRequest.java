package com.rajbhog.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryQcRequest {

    private boolean passed;

    @Size(max = 500, message = "QC notes cannot exceed 500 characters")
    private String notes;
}
