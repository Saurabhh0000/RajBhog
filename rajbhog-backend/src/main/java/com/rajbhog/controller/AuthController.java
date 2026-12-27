package com.rajbhog.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.GoogleLoginRequest;
import com.rajbhog.dto.request.SendOtpRequest;
import com.rajbhog.dto.request.VerifyOtpRequest;
import com.rajbhog.dto.response.ApiResponse;
import com.rajbhog.dto.response.AuthResponse;
import com.rajbhog.security.CookieService;
import com.rajbhog.security.JwtService;
import com.rajbhog.service.AuthService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "OTP based authentication APIs")
public class AuthController {

    private final AuthService authService;
    private final CookieService cookieService;
    private final JwtService jwtService;

    /**
     * Send OTP to email (Login / Registration)
     */
    
    @Operation(summary = "Send OTP to email")
    @PostMapping("/send-otp")
    public ResponseEntity<ApiResponse> sendOtp(
            @Valid @RequestBody SendOtpRequest request) {

        authService.sendOtp(request.getEmail());

        return ResponseEntity.ok(
                new ApiResponse(true, "OTP sent successfully")
        );
    }

    /**
     * Verify OTP and login / auto-register user
     */
    @Operation(summary = "Verify OTP and login")
    @PostMapping("/verify-otp")
    public ResponseEntity<AuthResponse> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {

        AuthResponse response =
                authService.verifyOtpAndLogin(
                        request.getEmail(),
                        request.getOtp()
                );

        cookieService.attachAuthCookie(httpRequest, httpResponse, response.getToken());
        return ResponseEntity.ok(response);
    }

    /**
     * Verify Google ID token and login / auto-register user
     */
    @Operation(summary = "Login or sign up with Google")
    @PostMapping("/google")
    public ResponseEntity<AuthResponse> loginWithGoogle(
            @Valid @RequestBody GoogleLoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {

        AuthResponse response = authService.loginWithGoogle(request.getIdToken());
        cookieService.attachAuthCookie(httpRequest, httpResponse, response.getToken());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Check active HttpOnly cookie session")
    @GetMapping("/session")
    public ResponseEntity<Map<String, Object>> getSession(HttpServletRequest httpRequest) {
        String token = cookieService.extractAuthCookie(httpRequest);
        if (token == null || !jwtService.isValid(token)) {
            return ResponseEntity.ok(Map.of("authenticated", false));
        }
        return ResponseEntity.ok(Map.of(
                "authenticated", true,
                "email", jwtService.getEmail(token),
                "role", jwtService.getRole(token)
        ));
    }

    @Operation(summary = "Logout and clear HttpOnly auth cookie")
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse> logout(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {

        cookieService.clearAuthCookie(httpRequest, httpResponse);
        return ResponseEntity.ok(new ApiResponse(true, "Logged out successfully"));
    }
}
