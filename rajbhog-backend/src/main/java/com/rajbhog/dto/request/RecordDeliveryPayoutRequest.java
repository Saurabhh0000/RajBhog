package com.rajbhog.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RecordDeliveryPayoutRequest {

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
    private BigDecimal amount;

    @NotBlank(message = "Payout type is required")
    @Pattern(regexp = "^(SALARY|INCENTIVE|BONUS|REIMBURSEMENT)$", message = "Invalid payout type")
    private String payoutType; // SALARY, INCENTIVE, BONUS, REIMBURSEMENT

    @NotBlank(message = "Payment method is required")
    @Pattern(regexp = "^(BANK_TRANSFER|UPI|CASH)$", message = "Invalid payment method")
    private String paymentMethod; // BANK_TRANSFER, UPI, CASH

    @NotBlank(message = "Period label is required")
    @Size(min = 3, max = 60, message = "Period label must be between 3 and 60 characters")
    private String periodLabel; // e.g., "December 2026"

    @Size(max = 80, message = "Transaction reference cannot exceed 80 characters")
    private String transactionRef;

    @Size(max = 300, message = "Notes cannot exceed 300 characters")
    private String notes;
}
