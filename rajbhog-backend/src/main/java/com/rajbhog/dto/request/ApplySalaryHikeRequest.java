package com.rajbhog.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ApplySalaryHikeRequest {

    @Min(value = 1, message = "Hike percentage must be at least 1%")
    @Max(value = 100, message = "Hike percentage cannot exceed 100%")
    private int percent;

    @Size(max = 300, message = "Notes cannot exceed 300 characters")
    private String notes;
}
