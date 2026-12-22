package com.rajbhog.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.response.StoreSettingResponse;
import com.rajbhog.service.StoreSettingService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
public class PublicSettingsController {

    private final StoreSettingService storeSettingService;

    @GetMapping("/public")
    public ResponseEntity<StoreSettingResponse> getPublicSettings() {
        return ResponseEntity.ok(storeSettingService.getPublicSettings());
    }
}
