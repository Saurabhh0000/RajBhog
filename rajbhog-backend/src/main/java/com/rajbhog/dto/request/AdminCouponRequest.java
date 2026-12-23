package com.rajbhog.dto.request;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.rajbhog.enums.DiscountType;
import com.rajbhog.enums.UserType;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminCouponRequest {

    @NotBlank(message = "Coupon code is required")
    @Pattern(regexp = "^[A-Za-z0-9_-]{3,32}$", message = "Coupon code must be 3-32 letters, numbers, hyphens or underscores")
    private String code;

    @NotNull(message = "Discount type is required")
    private DiscountType discountType; // FLAT / PERCENT

    @NotNull(message = "Discount value is required")
    @DecimalMin(value = "0.01", message = "Discount value must be greater than 0")
    private BigDecimal discountValue;

    @NotNull(message = "Minimum order amount is required")
    @Min(value = 0, message = "Minimum order amount cannot be negative")
    private BigDecimal minOrderAmount;

    @NotNull(message = "Expiry date is required")
    private LocalDateTime expiryAt;
    
    private Boolean showBanner;
    @Size(max = 180, message = "Banner text cannot exceed 180 characters")
    private String bannerText;
    private UserType userType;

    @NotNull(message = "Max usage is required")
    @Min(value = 1, message = "Max usage must be at least 1")
    private Integer maxUsage;

    private Boolean isActive;
}
