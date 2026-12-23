package com.rajbhog.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.rajbhog.entity.DeliveryAttendance;
import com.rajbhog.entity.Order;

/**
 * Single source of truth for:
 * - 8-hour duty shift classification (FULL_DAY >= 7.5h, HALF_DAY 4h–7.5h, ABSENT < 4h)
 * - 4-digit delivery OTP generation
 * - Rating & Attendance based Salary Hike tier recommendations
 */
public final class RiderPerformanceHelper {

    public static final int SHIFT_FULL_MINUTES = 480;     // 8 hours standard shift
    public static final int FULL_DAY_MIN_MINUTES = 450;   // 7.5 hours grace -> FULL_DAY
    public static final int HALF_DAY_MIN_MINUTES = 240;   // 4 hours -> HALF_DAY

    private static final SecureRandom RANDOM = new SecureRandom();

    private RiderPerformanceHelper() {}

    /** Cryptographically random 4-digit OTP (1000–9999). */
    public static String generateDeliveryOtp() {
        int code = 1000 + RANDOM.nextInt(9000);
        return String.valueOf(code);
    }

    /** Compute live worked minutes (if checked out, exact; if still checked in today, up to now). */
    public static Long computeWorkedMinutes(DeliveryAttendance a) {
        if (a.getCheckInAt() == null) return null;
        if (a.getCheckOutAt() != null) {
            return Math.max(0L, Duration.between(a.getCheckInAt(), a.getCheckOutAt()).toMinutes());
        }
        if (LocalDate.now().equals(a.getAttendanceDate())) {
            return Math.max(0L, Duration.between(a.getCheckInAt(), LocalDateTime.now()).toMinutes());
        }
        return null;
    }

    /** Classify 8-hour shift status at checkout. */
    public static String classifyShiftByMinutes(long workedMinutes) {
        if (workedMinutes >= FULL_DAY_MIN_MINUTES) return "FULL_DAY";
        if (workedMinutes >= HALF_DAY_MIN_MINUTES) return "HALF_DAY";
        return "ABSENT";
    }

    /** Normalize legacy "PRESENT" records cleanly to "FULL_DAY". */
    public static boolean isFullDay(String status) {
        return "FULL_DAY".equalsIgnoreCase(status) || "PRESENT".equalsIgnoreCase(status);
    }

    public record PerformanceMetrics(
            double averageRating,
            long ratingCount,
            long fullDaysThisMonth,
            long halfDaysThisMonth,
            long absentDaysThisMonth,
            double attendancePercent,
            int recommendedHikePercent,
            BigDecimal recommendedNewSalary,
            String hikeTierLabel
    ) {}

    public static PerformanceMetrics calculate(
            List<Order> riderOrders,
            List<DeliveryAttendance> monthAttendance,
            BigDecimal currentMonthlySalary
    ) {
        long ratingCount = 0;
        long ratingSum = 0;
        for (Order o : riderOrders) {
            if (o.getDeliveryRating() != null && o.getDeliveryRating() >= 1 && o.getDeliveryRating() <= 5) {
                ratingCount++;
                ratingSum += o.getDeliveryRating();
            }
        }
        double avgRating = ratingCount > 0
                ? Math.round(((double) ratingSum / ratingCount) * 10.0) / 10.0
                : 0.0;

        long fullDays = 0;
        long halfDays = 0;
        long absentDays = 0;
        for (DeliveryAttendance a : monthAttendance) {
            String st = a.getStatus() == null ? "" : a.getStatus().toUpperCase();
            if (isFullDay(st)) fullDays++;
            else if ("HALF_DAY".equals(st)) halfDays++;
            else if ("ABSENT".equals(st)) absentDays++;
        }

        long trackedDays = fullDays + halfDays + absentDays;
        double attendancePct = trackedDays > 0
                ? Math.round((((fullDays + (halfDays * 0.5)) / trackedDays) * 100.0) * 10.0) / 10.0
                : 0.0;

        int hikePct;
        String tier;
        if (ratingCount >= 1 && trackedDays >= 1 && avgRating >= 4.5 && attendancePct >= 90.0) {
            hikePct = 15;
            tier = "Top Performer (+15%)";
        } else if (ratingCount >= 1 && trackedDays >= 1 && avgRating >= 4.0 && attendancePct >= 80.0) {
            hikePct = 10;
            tier = "Excellent (+10%)";
        } else if (ratingCount >= 1 && trackedDays >= 1 && avgRating >= 3.5 && attendancePct >= 70.0) {
            hikePct = 5;
            tier = "Good (+5%)";
        } else if (ratingCount == 0 && trackedDays == 0) {
            hikePct = 0;
            tier = "No data yet";
        } else {
            hikePct = 0;
            tier = "Keep growing (0%)";
        }

        BigDecimal base = currentMonthlySalary != null ? currentMonthlySalary : BigDecimal.ZERO;
        BigDecimal newSalary = hikePct > 0
                ? base.multiply(BigDecimal.valueOf(100 + hikePct))
                        .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP)
                : base;

        return new PerformanceMetrics(
                avgRating,
                ratingCount,
                fullDays,
                halfDays,
                absentDays,
                attendancePct,
                hikePct,
                newSalary,
                tier
        );
    }
}
