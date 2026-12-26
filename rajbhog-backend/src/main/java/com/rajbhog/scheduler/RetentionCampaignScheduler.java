package com.rajbhog.scheduler;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.rajbhog.service.RetentionCampaignService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class RetentionCampaignScheduler {

    private final RetentionCampaignService retentionCampaignService;

    // Daily at 10:00 AM IST: inactive login escalating discounts + inactive order expiring wallet credits + WhatsApp/Emails
    @Scheduled(cron = "0 0 10 * * *", zone = "Asia/Kolkata")
    public void runDailyRetention() {
        retentionCampaignService.runAutomatedRetentionCycle();
    }
}
