package com.rajbhog.service;

import java.util.List;

import com.rajbhog.dto.request.CampaignRequest;
import com.rajbhog.dto.response.RetentionRunSummaryResponse;
import com.rajbhog.entity.EmailCampaign;

public interface RetentionCampaignService {
    List<EmailCampaign> getAllCampaigns();
    EmailCampaign createOrSendCampaign(CampaignRequest request, String adminEmail);
    RetentionRunSummaryResponse runAutomatedRetentionCycle();
    int dispatchDueScheduledCampaigns();
}
