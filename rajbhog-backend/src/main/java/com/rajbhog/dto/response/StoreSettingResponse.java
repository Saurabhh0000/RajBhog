package com.rajbhog.dto.response;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StoreSettingResponse {
    private String storeName;
    private String tagline;
    private String supportEmail;
    private String phone;
    private String address;
    private String hours;

    private Integer freeDeliveryThreshold;
    private Integer deliveryFee;
    private String deliveryWindow;
    private boolean enableCod;
    private boolean enableOnline;
    private boolean maintenanceMode;
    private boolean enforceServiceHours;
    private String serviceStartTime;
    private String serviceEndTime;
    private boolean serviceOpenNow;

    private boolean notifyOrders;
    private boolean notifyReturns;
    private boolean notifyContacts;
    private Integer lowStockThreshold;

    private String updatedBy;
    private LocalDateTime updatedAt;
}
