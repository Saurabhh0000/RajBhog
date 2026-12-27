package com.rajbhog.security;

import java.time.Duration;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class CookieService {

    public static final String AUTH_COOKIE_NAME = "rb_auth";
    private static final long AUTH_COOKIE_MAX_AGE_SECONDS = Duration.ofDays(7).toSeconds();

    private boolean isSecureRequest(HttpServletRequest request) {
        if (request == null) return false;
        String forwardedProto = request.getHeader("X-Forwarded-Proto");
        if (forwardedProto != null) {
            return "https".equalsIgnoreCase(forwardedProto.trim());
        }
        return request.isSecure();
    }

    public void attachAuthCookie(
            HttpServletRequest request,
            HttpServletResponse response,
            String token
    ) {
        if (token == null || token.isBlank()) return;
        boolean secure = isSecureRequest(request);

        ResponseCookie cookie = ResponseCookie.from(AUTH_COOKIE_NAME, token)
                .httpOnly(true)
                .secure(secure)
                .path("/")
                .maxAge(AUTH_COOKIE_MAX_AGE_SECONDS)
                .sameSite(secure ? "None" : "Lax")
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    public void clearAuthCookie(
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        boolean secure = isSecureRequest(request);

        ResponseCookie cookie = ResponseCookie.from(AUTH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secure)
                .path("/")
                .maxAge(0)
                .sameSite(secure ? "None" : "Lax")
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    public String extractAuthCookie(HttpServletRequest request) {
        if (request == null || request.getCookies() == null) return null;
        for (Cookie cookie : request.getCookies()) {
            if (AUTH_COOKIE_NAME.equals(cookie.getName())) {
                String value = cookie.getValue();
                return (value != null && !value.isBlank()) ? value : null;
            }
        }
        return null;
    }
}
