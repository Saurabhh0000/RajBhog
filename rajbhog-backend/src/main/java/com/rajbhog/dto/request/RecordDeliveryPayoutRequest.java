package com.rajbhog.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RecordDeliveryPayoutRequest {

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
    private BigDecimal amount;

    @NotBlank(message = "Payout type is required")
    private String payoutType; // SALARY, INCENTIVE, BONUS, REIMBURSEMENT

    @NotBlank(message = "Payment method is required")
    private String paymentMethod; // BANK_TRANSFER, UPI, CASH

    @NotBlank(message = "Period label is required")
    private String periodLabel; // e.g., "December 2026"

    private String transactionRef;
    private String notes;
}
