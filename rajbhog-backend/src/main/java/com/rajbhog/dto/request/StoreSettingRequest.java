package com.rajbhog.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StoreSettingRequest {

    @NotBlank(message = "Store name is required")
    private String storeName;

    private String tagline;

    @NotBlank(message = "Support email is required")
    @Email(message = "Enter a valid support email")
    private String supportEmail;

    private String phone;
    private String address;
    private String hours;

    @NotNull
    @Min(value = 0, message = "Free delivery threshold cannot be negative")
    private Integer freeDeliveryThreshold;

    @NotNull
    @Min(value = 0, message = "Delivery fee cannot be negative")
    private Integer deliveryFee;

    private String deliveryWindow;

    private boolean enableCod;
    private boolean enableOnline;
    private boolean maintenanceMode;

    private boolean notifyOrders;
    private boolean notifyReturns;
    private boolean notifyContacts;

    @NotNull
    @Min(value = 1, message = "Low stock threshold must be at least 1")
    private Integer lowStockThreshold;
}
