package com.rajbhog.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminProductVariantRequest {

    @NotNull(message = "Product is required")
    private Long productId;

    @NotBlank(message = "Pack size / unit is required")
    @Size(max = 40, message = "Unit label cannot exceed 40 characters")
    private String unit; // 500g, 1kg, 1L

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.01", message = "Price must be greater than 0")
    private BigDecimal price;

    @NotNull(message = "Stock is required")
    @Min(value = 0, message = "Stock cannot be negative")
    private Integer stock;

    private Boolean isActive;
}
