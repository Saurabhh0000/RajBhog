package com.rajbhog.service.impl;

import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.config.CacheConfig;

import com.rajbhog.dto.request.StoreSettingRequest;
import com.rajbhog.dto.response.StoreSettingResponse;
import com.rajbhog.entity.StoreSetting;
import com.rajbhog.enums.Role;
import com.rajbhog.repository.StoreSettingRepository;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.StoreSettingService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class StoreSettingServiceImpl implements StoreSettingService {

    private final StoreSettingRepository storeSettingRepository;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public StoreSettingResponse getAdminSettings() {
        return mapAdmin(getOrDefault());
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = CacheConfig.CACHE_PUBLIC_SETTINGS)
    public StoreSettingResponse getPublicSettings() {
        StoreSetting s = getOrDefault();
        return StoreSettingResponse.builder()
                .storeName(s.getStoreName())
                .tagline(s.getTagline())
                .supportEmail(s.getSupportEmail())
                .phone(s.getPhone())
                .address(s.getAddress())
                .hours(s.getHours())
                .freeDeliveryThreshold(s.getFreeDeliveryThreshold())
                .deliveryFee(s.getDeliveryFee())
                .deliveryWindow(s.getDeliveryWindow())
                .enableCod(s.isEnableCod())
                .enableOnline(s.isEnableOnline())
                .maintenanceMode(s.isMaintenanceMode())
                .enforceServiceHours(resolveEnforceHours(s))
                .serviceStartTime(resolveStartTime(s))
                .serviceEndTime(resolveEndTime(s))
                .serviceOpenNow(computeServiceOpenNow(resolveEnforceHours(s), resolveStartTime(s), resolveEndTime(s)))
                .updatedAt(s.getUpdatedAt())
                .build();
    }

    @Override
    @CacheEvict(value = CacheConfig.CACHE_PUBLIC_SETTINGS, allEntries = true)
    public StoreSettingResponse updateSettings(StoreSettingRequest request, String updatedBy) {
        StoreSetting setting = storeSettingRepository.findById(StoreSetting.SINGLETON_ID)
                .orElseGet(this::buildDefault);

        setting.setId(StoreSetting.SINGLETON_ID);
        setting.setStoreName(request.getStoreName().trim());
        setting.setTagline(trimOrEmpty(request.getTagline()));
        setting.setSupportEmail(request.getSupportEmail().trim());
        setting.setPhone(trimOrEmpty(request.getPhone()));
        setting.setAddress(trimOrEmpty(request.getAddress()));
        setting.setHours(trimOrEmpty(request.getHours()));

        setting.setFreeDeliveryThreshold(request.getFreeDeliveryThreshold());
        setting.setDeliveryFee(request.getDeliveryFee());
        setting.setDeliveryWindow(trimOrEmpty(request.getDeliveryWindow()));
        setting.setEnableCod(request.isEnableCod());
        setting.setEnableOnline(request.isEnableOnline());
        setting.setMaintenanceMode(request.isMaintenanceMode());
        setting.setEnforceServiceHours(request.getEnforceServiceHours() != null ? request.getEnforceServiceHours() : true);
        setting.setServiceStartTime(normalizeTime(request.getServiceStartTime(), "07:00"));
        setting.setServiceEndTime(normalizeTime(request.getServiceEndTime(), "21:30"));

        setting.setNotifyOrders(request.isNotifyOrders());
        setting.setNotifyReturns(request.isNotifyReturns());
        setting.setNotifyContacts(request.isNotifyContacts());
        setting.setLowStockThreshold(request.getLowStockThreshold());
        setting.setUpdatedBy(updatedBy);

        StoreSetting saved = storeSettingRepository.save(setting);
        StoreSettingResponse response = mapAdmin(saved);
        try {
            StoreSettingResponse publicPayload = getPublicSettings();
            notificationService.broadcastEventToRole(Role.CUSTOMER, "SETTINGS_UPDATED", publicPayload);
            notificationService.broadcastEventToRole(Role.ADMIN, "SETTINGS_UPDATED", response);
            notificationService.broadcastEventToRole(Role.DELIVERY_BOY, "SETTINGS_UPDATED", publicPayload);
        } catch (Exception ignored) {
            // Non-blocking live sync
        }
        return response;
    }

    private StoreSetting getOrDefault() {
        return storeSettingRepository.findById(StoreSetting.SINGLETON_ID)
                .orElseGet(this::buildDefault);
    }

    private StoreSetting buildDefault() {
        return StoreSetting.builder()
                .id(StoreSetting.SINGLETON_ID)
                .storeName("RAJBHOG")
                .tagline("जो भी खाए, दोस्त बन जाए")
                .supportEmail("rajbhogstore@gmail.com")
                .phone("+91 98765 43210")
                .address("Nokha, Sasaram, Rohtas, Bihar — 802215")
                .hours("Open daily · 7:00 AM – 9:30 PM")
                .freeDeliveryThreshold(499)
                .deliveryFee(30)
                .deliveryWindow("Same-day local delivery (2–4 hrs)")
                .enableCod(true)
                .enableOnline(true)
                .maintenanceMode(false)
                .enforceServiceHours(true)
                .serviceStartTime("07:00")
                .serviceEndTime("21:30")
                .notifyOrders(true)
                .notifyReturns(true)
                .notifyContacts(true)
                .lowStockThreshold(5)
                .build();
    }

    private StoreSettingResponse mapAdmin(StoreSetting s) {
        return StoreSettingResponse.builder()
                .storeName(s.getStoreName())
                .tagline(s.getTagline())
                .supportEmail(s.getSupportEmail())
                .phone(s.getPhone())
                .address(s.getAddress())
                .hours(s.getHours())
                .freeDeliveryThreshold(s.getFreeDeliveryThreshold())
                .deliveryFee(s.getDeliveryFee())
                .deliveryWindow(s.getDeliveryWindow())
                .enableCod(s.isEnableCod())
                .enableOnline(s.isEnableOnline())
                .maintenanceMode(s.isMaintenanceMode())
                .enforceServiceHours(resolveEnforceHours(s))
                .serviceStartTime(resolveStartTime(s))
                .serviceEndTime(resolveEndTime(s))
                .serviceOpenNow(computeServiceOpenNow(resolveEnforceHours(s), resolveStartTime(s), resolveEndTime(s)))
                .notifyOrders(s.isNotifyOrders())
                .notifyReturns(s.isNotifyReturns())
                .notifyContacts(s.isNotifyContacts())
                .lowStockThreshold(s.getLowStockThreshold())
                .updatedBy(s.getUpdatedBy())
                .updatedAt(s.getUpdatedAt())
                .build();
    }

    @Override
    public boolean isServiceOpenNow(StoreSettingResponse settings) {
        if (settings == null || !settings.isEnforceServiceHours()) {
            return true;
        }
        return computeServiceOpenNow(true, settings.getServiceStartTime(), settings.getServiceEndTime());
    }

    @Override
    public String formatServiceHoursLabel(StoreSettingResponse settings) {
        String start = settings != null ? settings.getServiceStartTime() : "07:00";
        String end = settings != null ? settings.getServiceEndTime() : "21:30";
        return format12h(start, "7:00 AM") + " – " + format12h(end, "9:30 PM");
    }

    private boolean resolveEnforceHours(StoreSetting s) {
        return s.getEnforceServiceHours() == null || Boolean.TRUE.equals(s.getEnforceServiceHours());
    }

    private String resolveStartTime(StoreSetting s) {
        return normalizeTime(s.getServiceStartTime(), "07:00");
    }

    private String resolveEndTime(StoreSetting s) {
        return normalizeTime(s.getServiceEndTime(), "21:30");
    }

    private String normalizeTime(String raw, String fallback) {
        if (raw == null || raw.isBlank()) return fallback;
        try {
            LocalTime parsed = LocalTime.parse(raw.trim());
            return parsed.format(DateTimeFormatter.ofPattern("HH:mm"));
        } catch (Exception e) {
            return fallback;
        }
    }

    private boolean computeServiceOpenNow(boolean enforce, String startStr, String endStr) {
        if (!enforce) return true;
        try {
            LocalTime now = LocalTime.now(ZoneId.of("Asia/Kolkata"));
            LocalTime start = LocalTime.parse(normalizeTime(startStr, "07:00"));
            LocalTime end = LocalTime.parse(normalizeTime(endStr, "21:30"));
            if (!end.isBefore(start)) {
                return !now.isBefore(start) && !now.isAfter(end);
            }
            return !now.isBefore(start) || !now.isAfter(end);
        } catch (Exception e) {
            return true;
        }
    }

    private String format12h(String raw, String fallback) {
        try {
            LocalTime t = LocalTime.parse(normalizeTime(raw, "07:00"));
            return t.format(DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH)).toUpperCase(Locale.ENGLISH);
        } catch (Exception e) {
            return fallback;
        }
    }

    private String trimOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }
}
