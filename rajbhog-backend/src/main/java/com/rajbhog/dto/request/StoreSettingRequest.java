package com.rajbhog.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StoreSettingRequest {

    @NotBlank(message = "Store name is required")
    @Size(min = 2, max = 100, message = "Store name must be between 2 and 100 characters")
    private String storeName;

    @Size(max = 160, message = "Tagline cannot exceed 160 characters")
    private String tagline;

    @NotBlank(message = "Support email is required")
    @Email(message = "Enter a valid support email")
    private String supportEmail;

    @Size(max = 20, message = "Phone number cannot exceed 20 characters")
    private String phone;
    @Size(max = 250, message = "Address cannot exceed 250 characters")
    private String address;
    @Size(max = 120, message = "Store hours cannot exceed 120 characters")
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
    private Boolean enforceServiceHours;
    private String serviceStartTime;
    private String serviceEndTime;

    private boolean notifyOrders;
    private boolean notifyReturns;
    private boolean notifyContacts;

    @NotNull
    @Min(value = 1, message = "Low stock threshold must be at least 1")
    private Integer lowStockThreshold;
}
