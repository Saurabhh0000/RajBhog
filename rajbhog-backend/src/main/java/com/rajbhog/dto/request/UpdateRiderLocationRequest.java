package com.rajbhog.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateRiderLocationRequest {
    private Double latitude;
    private Double longitude;
}
