package com.rajbhog.controller.admin;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.StoreSettingRequest;
import com.rajbhog.dto.response.StoreSettingResponse;
import com.rajbhog.service.StoreSettingService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/settings")
@RequiredArgsConstructor
public class AdminSettingsController {

    private final StoreSettingService storeSettingService;

    @GetMapping
    public ResponseEntity<StoreSettingResponse> getSettings() {
        return ResponseEntity.ok(storeSettingService.getAdminSettings());
    }

    @PutMapping
    public ResponseEntity<StoreSettingResponse> updateSettings(
            @Valid @RequestBody StoreSettingRequest request,
            Authentication authentication
    ) {
        String adminEmail = authentication != null ? authentication.getName() : "admin";
        return ResponseEntity.ok(storeSettingService.updateSettings(request, adminEmail));
    }
}
