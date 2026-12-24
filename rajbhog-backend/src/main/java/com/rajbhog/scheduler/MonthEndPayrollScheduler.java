package com.rajbhog.scheduler;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.rajbhog.service.MonthEndPayrollService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class MonthEndPayrollScheduler {

    private final MonthEndPayrollService monthEndPayrollService;

    /**
     * Runs every hour (IST) to:
     * 1. Send hourly Admin approval reminder 1-2 days before month-end while on hold.
     * 2. Automatically disburse approved rider salaries via bank transfer on month-end day.
     */
    @Scheduled(cron = "0 0 * * * *", zone = "Asia/Kolkata")
    public void runHourlyCheck() {
        monthEndPayrollService.processHourlyPayrollCheck();
    }
}
