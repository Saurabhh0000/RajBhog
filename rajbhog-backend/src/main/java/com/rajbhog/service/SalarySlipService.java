package com.rajbhog.service;

import com.rajbhog.entity.DeliveryPayout;

public interface SalarySlipService {

    byte[] generateSalarySlipPdf(
            DeliveryPayout payout,
            String riderPhone,
            long fullDays,
            long halfDays,
            long absentDays,
            int attendancePercent,
            long deliveredThisMonth,
            double averageRating,
            long ratingCount
    );
}
