package com.rajbhog.service;

import com.rajbhog.dto.request.StoreSettingRequest;
import com.rajbhog.dto.response.StoreSettingResponse;

public interface StoreSettingService {

    StoreSettingResponse getAdminSettings();

    StoreSettingResponse getPublicSettings();

    StoreSettingResponse updateSettings(StoreSettingRequest request, String updatedBy);

    boolean isServiceOpenNow(StoreSettingResponse settings);

    String formatServiceHoursLabel(StoreSettingResponse settings);
}
