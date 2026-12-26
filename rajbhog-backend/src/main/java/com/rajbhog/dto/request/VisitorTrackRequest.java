package com.rajbhog.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VisitorTrackRequest {

    @Size(max = 80)
    private String visitorKey;

    @Size(max = 200)
    private String landingPage;

    @Size(max = 300)
    private String referrer;

    @Size(max = 120)
    private String utmSource;

    @Size(max = 120)
    private String utmMedium;

    @Size(max = 120)
    private String utmCampaign;

    @Size(max = 30)
    private String deviceType;

    @Size(max = 120)
    private String deviceName;
}
