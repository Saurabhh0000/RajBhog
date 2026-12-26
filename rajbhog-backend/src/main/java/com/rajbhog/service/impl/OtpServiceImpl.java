package com.rajbhog.service.impl;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import com.rajbhog.entity.OtpVerification;
import com.rajbhog.exception.ApiException;
import com.rajbhog.repository.OtpVerificationRepository;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.OtpService;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class OtpServiceImpl implements OtpService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int MAX_VERIFY_ATTEMPTS = 5;
    private static final int SEND_COOLDOWN_SECONDS = 30;

    private final OtpVerificationRepository otpRepository;
    private final EmailService emailService;

    private final Map<String, Integer> failedAttempts = new ConcurrentHashMap<>();
    private final Map<String, LocalDateTime> lastSentAt = new ConcurrentHashMap<>();

    @Override
    public void sendOtp(String email) {
        String key = email == null ? "" : email.trim().toLowerCase();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime previous = lastSentAt.get(key);
        if (previous != null && previous.plusSeconds(SEND_COOLDOWN_SECONDS).isAfter(now)) {
            throw new ApiException("Please wait 30 seconds before requesting another OTP.");
        }

        // Clear old OTPs and reset failed attempt counter
        otpRepository.deleteByEmail(key);
        failedAttempts.remove(key);
        lastSentAt.put(key, now);

        // Generate cryptographically strong 6-digit OTP
        String otp = generateOtp();

        // Save OTP
        OtpVerification otpEntity = OtpVerification.builder()
                .email(key)
                .otp(otp)
                .expiresAt(now.plusMinutes(5))
                .build();

        otpRepository.save(otpEntity);

        // Send email
        emailService.sendOtpEmail(key, otp);
    }

    @Override
    public boolean verifyOtp(String email, String otp) {
        String key = email == null ? "" : email.trim().toLowerCase();
        if (otp == null || otp.isBlank()) {
            return false;
        }

        int attempts = failedAttempts.getOrDefault(key, 0);
        if (attempts >= MAX_VERIFY_ATTEMPTS) {
            otpRepository.deleteByEmail(key);
            throw new ApiException("Too many incorrect OTP attempts. Please request a new OTP.");
        }

        boolean matched = otpRepository.findTopByEmailOrderByCreatedAtDesc(key)
                .filter(saved -> saved.getExpiresAt().isAfter(LocalDateTime.now()))
                .filter(saved -> constantTimeEquals(saved.getOtp(), otp.trim()))
                .map(valid -> {
                    otpRepository.deleteByEmail(key);
                    failedAttempts.remove(key);
                    return true;
                })
                .orElse(false);

        if (!matched) {
            int nextAttempts = attempts + 1;
            failedAttempts.put(key, nextAttempts);
            if (nextAttempts >= MAX_VERIFY_ATTEMPTS) {
                otpRepository.deleteByEmail(key);
            }
        }
        return matched;
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        return MessageDigest.isEqual(
                a.getBytes(StandardCharsets.UTF_8),
                b.getBytes(StandardCharsets.UTF_8)
        );
    }

    private String generateOtp() {
        return String.valueOf(100000 + SECURE_RANDOM.nextInt(900000));
    }
}
