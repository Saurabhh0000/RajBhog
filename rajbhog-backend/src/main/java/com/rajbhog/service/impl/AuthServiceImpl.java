package com.rajbhog.service.impl;

import java.util.List;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.rajbhog.dto.response.AuthResponse;
import com.rajbhog.entity.User;
import com.rajbhog.enums.Role;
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
            throw new com.rajbhog.exception.ApiException(
                    "Your delivery partner account has been deactivated. Please contact the store admin."
            );
        }

        user.setLastLoginAt(java.time.LocalDateTime.now());
        user = userRepository.save(user);

     // profile-based new user
        boolean isNewUser = user.getFullName() == null 
                || user.getFullName().trim().isEmpty();

     // 🔐 Generate JWT
        String token = jwtService.generateToken(
                user.getEmail(),
                user.getRole().name()
        );


     // send email only once
        if (isCreatedNow) {
            emailService.sendWelcomeEmail(user.getEmail());
        }

     // 📦 Response
        return AuthResponse.builder()
                .email(user.getEmail())
                .role(user.getRole())
                .token(token)
                .isNewUser(isNewUser)
                .message("Login successful")
                .build();
    }
}
