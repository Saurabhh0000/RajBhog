package com.rajbhog.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryQcRequest {

    private boolean passed;

    private String notes;
}
