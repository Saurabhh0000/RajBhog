package com.rajbhog.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.rajbhog.dto.response.UserProfileResponse;
import com.rajbhog.service.ProfileService;

import org.springframework.validation.annotation.Validated;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
@Validated
@Tag(name = "User Profile")
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> getMyProfile() {
        return ResponseEntity.ok(profileService.getMyProfile());
    }

    @PutMapping("/name")
    public ResponseEntity<UserProfileResponse> updateFullName(
            @RequestParam @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 80, message = "Full name must be between 2 and 80 characters")
            @Pattern(regexp = "^[^<>\"'`;]*$", message = "Full name contains invalid characters") String fullName) {
        return ResponseEntity.ok(profileService.updateFullName(fullName));
    }
}
