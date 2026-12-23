package com.rajbhog.service.impl;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
                .updatedAt(s.getUpdatedAt())
                .build();
    }

    @Override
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
                .notifyOrders(s.isNotifyOrders())
                .notifyReturns(s.isNotifyReturns())
                .notifyContacts(s.isNotifyContacts())
                .lowStockThreshold(s.getLowStockThreshold())
                .updatedBy(s.getUpdatedBy())
                .updatedAt(s.getUpdatedAt())
                .build();
    }

    private String trimOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }
}
