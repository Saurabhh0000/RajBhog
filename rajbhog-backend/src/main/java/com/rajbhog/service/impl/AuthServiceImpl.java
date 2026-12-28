package com.rajbhog.service.impl;

import java.time.Duration;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import com.rajbhog.dto.response.AuthResponse;
import com.rajbhog.entity.User;
import com.rajbhog.enums.Role;
import com.rajbhog.exception.ApiException;
import com.rajbhog.exception.InvalidOtpException;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.AuthService;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.OtpService;
import com.rajbhog.security.JwtService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final OtpService otpService;
    private final EmailService emailService;
    private final JwtService jwtService;
    private final WebClient.Builder webClientBuilder;

    @Value("${google.client-id:}")
    private String googleClientId;


    @Override
    public void sendOtp(String email) {
        String normalized = email == null ? "" : email.trim().toLowerCase();
        userRepository.findByEmail(normalized).ifPresent(user -> {
            if (user.getRole() == Role.DELIVERY_BOY && !user.isActiveAccount()) {
                throw new com.rajbhog.exception.ApiException(
                        "Your delivery partner account has been deactivated. Please contact the store admin."
                );
            }
        });
        otpService.sendOtp(normalized);
    }

    @Override
    public AuthResponse verifyOtpAndLogin(String email, String otp) {
        String normalized = email == null ? "" : email.trim().toLowerCase();

        // Reject deactivated riders before issuing JWT
        userRepository.findByEmail(normalized).ifPresent(existing -> {
            if (existing.getRole() == Role.DELIVERY_BOY && !existing.isActiveAccount()) {
                throw new com.rajbhog.exception.ApiException(
                        "Your delivery partner account has been deactivated. Please contact the store admin."
                );
            }
        });

        // 1️⃣ Verify OTP
        boolean valid = otpService.verifyOtp(normalized, otp);
        if (!valid) {
            throw new InvalidOtpException();
        }

        User user = userRepository.findByEmail(normalized).orElse(null);
        boolean isCreatedNow = false;
        if (user == null) {
            user = userRepository.save(
                    User.builder()
                            .email(normalized)
                            .role(Role.CUSTOMER)
                            .isVerified(true)
                            .active(true)
                            .build()
            );
            isCreatedNow = true;
        }

        if (user.getRole() == Role.DELIVERY_BOY && !user.isActiveAccount()) {
            throw new ApiException(
                    "Your delivery partner account has been deactivated. Please contact the store admin."
            );
        }

        return finalizeLogin(user, isCreatedNow);
    }

    @Override
    public AuthResponse loginWithGoogle(String idToken) {
        if (idToken == null || idToken.isBlank()) {
            throw new ApiException("Google sign-in token is missing.");
        }

        Map<String, Object> tokenInfo;
        try {
            tokenInfo = webClientBuilder.build()
                    .get()
                    .uri("https://oauth2.googleapis.com/tokeninfo?id_token={token}", idToken.trim())
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .timeout(Duration.ofSeconds(10))
                    .block();
        } catch (Exception ex) {
            throw new ApiException("Google sign-in verification failed. Please try again.");
        }

        if (tokenInfo == null || tokenInfo.get("email") == null) {
            throw new ApiException("Unable to verify your Google account email.");
        }

        Object verifiedObj = tokenInfo.get("email_verified");
        boolean emailVerified = "true".equalsIgnoreCase(String.valueOf(verifiedObj));
        if (!emailVerified) {
            throw new ApiException("Your Google email address is not verified.");
        }

        if (googleClientId != null && !googleClientId.isBlank()) {
            String aud = String.valueOf(tokenInfo.getOrDefault("aud", ""));
            if (!googleClientId.trim().equals(aud)) {
                throw new ApiException("Google sign-in token does not match this application.");
            }
        }

        String normalized = String.valueOf(tokenInfo.get("email")).trim().toLowerCase();
        String googleName = tokenInfo.get("name") != null
                ? String.valueOf(tokenInfo.get("name")).trim()
                : null;
        if (googleName != null && (googleName.isBlank() || googleName.length() > 80)) {
            googleName = null;
        }

        User user = userRepository.findByEmail(normalized).orElse(null);
        boolean isCreatedNow = false;
        if (user == null) {
            user = userRepository.save(
                    User.builder()
                            .email(normalized)
                            .fullName(googleName)
                            .role(Role.CUSTOMER)
                            .isVerified(true)
                            .active(true)
                            .build()
            );
            isCreatedNow = true;
        } else if ((user.getFullName() == null || user.getFullName().isBlank()) && googleName != null) {
            user.setFullName(googleName);
        }

        if (user.getRole() == Role.DELIVERY_BOY && !user.isActiveAccount()) {
            throw new ApiException(
                    "Your delivery partner account has been deactivated. Please contact the store admin."
            );
        }

        return finalizeLogin(user, isCreatedNow);
    }

    private AuthResponse finalizeLogin(User user, boolean isCreatedNow) {
        user.setLastLoginAt(java.time.LocalDateTime.now());
        user = userRepository.save(user);

        boolean isNewUser = user.getFullName() == null
                || user.getFullName().trim().isEmpty();

        String token = jwtService.generateToken(
                user.getEmail(),
                user.getRole().name()
        );

        if (isCreatedNow) {
            emailService.sendWelcomeEmail(user.getEmail());
        }

        return AuthResponse.builder()
                .email(user.getEmail())
                .role(user.getRole())
                .token(token)
                .isNewUser(isNewUser)
                .message("Login successful")
                .build();
    }
}
