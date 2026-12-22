package com.rajbhog.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AssignDeliveryBoyRequest {

    // Null unassigns the delivery boy from the order
    private Long deliveryBoyId;
}
