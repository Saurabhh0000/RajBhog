package com.rajbhog.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RetentionRunSummaryResponse {
    private int reengagementEmailsSent;
    private int winbackWalletCreditsIssued;
    private int scheduledCampaignsSent;
}
