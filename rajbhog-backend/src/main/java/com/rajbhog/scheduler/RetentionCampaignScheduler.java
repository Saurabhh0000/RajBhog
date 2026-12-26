package com.rajbhog.scheduler;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.rajbhog.service.RetentionCampaignService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class RetentionCampaignScheduler {

    private final RetentionCampaignService retentionCampaignService;

    // Every 1 minute: dispatch any due scheduled Festival / New Year / Sale campaigns on time
    @Scheduled(fixedRate = 60 * 1000L, initialDelay = 30 * 1000L)
    public void runScheduledCampaigns() {
        retentionCampaignService.dispatchDueScheduledCampaigns();
    }

    // Daily at 10:00 AM IST: inactive login escalating discounts + inactive order expiring wallet credits + WhatsApp/Emails
    @Scheduled(cron = "0 0 10 * * *", zone = "Asia/Kolkata")
    public void runDailyRetention() {
        retentionCampaignService.runAutomatedRetentionCycle();
    }
}
