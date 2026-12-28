package com.rajbhog.scheduler;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.response.StoreSettingResponse;
import com.rajbhog.entity.DeliveryAttendance;
import com.rajbhog.entity.User;
import com.rajbhog.enums.Role;
import com.rajbhog.repository.DeliveryAttendanceRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.StoreSettingService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Daily automatic rider attendance marker:
 * Store opens at 07:00 AM IST with a 10-minute grace window (until 07:10 AM IST).
 * Any active delivery partner who has not checked in by 07:10 AM IST is
 * automatically marked ABSENT for that day (editable later by Admin).
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class RiderAttendanceScheduler {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final int CHECKIN_GRACE_MINUTES = 10;
    private static final DateTimeFormatter TIME_LABEL = DateTimeFormatter.ofPattern("h:mm a");

    private final UserRepository userRepository;
    private final DeliveryAttendanceRepository deliveryAttendanceRepository;
    private final StoreSettingService storeSettingService;
    private final NotificationService notificationService;

    @Scheduled(cron = "0 11 7 * * *", zone = "Asia/Kolkata")
    @Transactional
    public void runMorningCutoff() {
        markAbsentAfterGraceWindow();
    }

    @Scheduled(cron = "0 */15 7-22 * * *", zone = "Asia/Kolkata")
    @Transactional
    public void runCatchUpCutoff() {
        markAbsentAfterGraceWindow();
    }

    @Transactional
    public int markAbsentAfterGraceWindow() {
        StoreSettingResponse settings = storeSettingService.getAdminSettings();
        if (settings != null && settings.isMaintenanceMode()) {
            return 0;
        }

        LocalTime openTime = parseOpenTime(settings != null ? settings.getServiceStartTime() : null);
        LocalTime cutoff = openTime.plusMinutes(CHECKIN_GRACE_MINUTES);
        LocalTime nowIst = LocalTime.now(IST);

        if (nowIst.isBefore(cutoff)) {
            return 0;
        }

        LocalDate today = LocalDate.now(IST);
        List<User> riders = userRepository.findByRole(Role.DELIVERY_BOY);
        int marked = 0;

        for (User rider : riders) {
            if (!rider.isActiveAccount()) {
                continue;
            }
            boolean exists = deliveryAttendanceRepository
                    .findByDeliveryBoyAndAttendanceDate(rider, today)
                    .isPresent();
            if (exists) {
                continue;
            }

            DeliveryAttendance absent = DeliveryAttendance.builder()
                    .deliveryBoy(rider)
                    .attendanceDate(today)
                    .status("ABSENT")
                    .markedBy("SYSTEM_AUTO")
                    .notes("Auto-marked ABSENT (no check-in by " + cutoff.format(TIME_LABEL) + " IST)")
                    .build();
            deliveryAttendanceRepository.save(absent);
            if (rider.isOnDutyNow()) {
                rider.setOnDuty(false);
                userRepository.save(rider);
            }
            marked++;

            notificationService.sendDirectEvent(
                    rider.getEmail(),
                    "live_sync",
                    Map.of("type", "ATTENDANCE_UPDATED")
            );
        }

        if (marked > 0) {
            log.info("Auto-marked {} rider(s) ABSENT for {} after {} IST cutoff", marked, today, cutoff);
            notificationService.broadcastEventToRole(
                    Role.ADMIN,
                    "live_sync",
                    Map.of("type", "ATTENDANCE_UPDATED")
            );
        }
        return marked;
    }

    private LocalTime parseOpenTime(String raw) {
        if (raw == null || raw.isBlank()) {
            return LocalTime.of(7, 0);
        }
        try {
            return LocalTime.parse(raw.trim());
        } catch (Exception ignored) {
            return LocalTime.of(7, 0);
        }
    }
}
