package com.rajbhog.dto.request;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CampaignRequest {
    @NotBlank(message = "Campaign type is required")
    private String campaignType; // OFFER, SALE, FESTIVAL, NEW_YEAR, WINBACK

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Email subject is required")
    private String subject;

    @NotBlank(message = "Message body is required")
    private String messageBody;

    private String couponCode;
    private String discountLabel;
    private boolean sendWhatsApp;
    private LocalDateTime scheduledFor; // null = send immediately
}
