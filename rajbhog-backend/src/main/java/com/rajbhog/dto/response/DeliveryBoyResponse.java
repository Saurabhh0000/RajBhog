package com.rajbhog.dto.response;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryBoyResponse {

    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private boolean active;
    private LocalDateTime createdAt;

    private long activeDeliveries;
    private long completedDeliveries;
    private long pendingPickups;
    private long qcCompleted;
}
