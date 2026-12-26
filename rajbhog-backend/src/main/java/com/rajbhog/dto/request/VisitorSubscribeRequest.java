package com.rajbhog.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VisitorSubscribeRequest {

    @NotBlank(message = "Email address is required")
    @Email(message = "Please enter a valid email address")
    @Size(max = 160)
    private String email;

    @Size(max = 80)
    @Pattern(regexp = "^[^<>\"'`;]*$", message = "Name contains invalid characters")
    private String fullName;

    @Size(max = 20)
    @Pattern(regexp = "^(|[6-9]\\d{9})$", message = "Enter a valid 10-digit mobile number")
    private String phoneNumber;

    @Size(max = 80)
    private String visitorKey;

    @Size(max = 200)
    private String sourcePage;

    @Size(max = 120)
    private String utmSource;

    @Size(max = 120)
    private String utmMedium;

    @Size(max = 120)
    private String utmCampaign;

    @Size(max = 300)
    private String referrer;

    @Size(max = 30)
    private String deviceType;

    @Size(max = 120)
    private String deviceName;

    private boolean marketingConsent = true;
}
