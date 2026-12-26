package com.rajbhog.security;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Lightweight, dependency-free fixed-window IP rate limiter for public and sensitive endpoints.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final class WindowCounter {
        final long windowStartMs;
        final AtomicInteger count;

        WindowCounter(long windowStartMs) {
            this.windowStartMs = windowStartMs;
            this.count = new AtomicInteger(0);
        }
    }

    private record Rule(String bucket, int maxRequests, long windowMs) {}

    private final Map<String, WindowCounter> buckets = new ConcurrentHashMap<>();
    private volatile long lastCleanupMs = System.currentTimeMillis();

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String path = request.getServletPath();
        if (path == null || !path.startsWith("/api/")) {
            filterChain.doFilter(request, response);
            return;
        }

        // Do not rate-limit long-lived SSE stream connections or static image reads aggressively
        if ("/api/notifications/stream".equals(path) || path.startsWith("/api/uploads/images/")) {
            filterChain.doFilter(request, response);
            return;
        }

        Rule rule = resolveRule(path, request.getMethod());
        String clientIp = extractClientIp(request);
        String key = rule.bucket() + "|" + clientIp;

        long now = System.currentTimeMillis();
        cleanupIfNeeded(now);

        WindowCounter counter = buckets.compute(key, (k, existing) -> {
            if (existing == null || (now - existing.windowStartMs) >= rule.windowMs()) {
                return new WindowCounter(now);
            }
            return existing;
        });

        int current = counter.count.incrementAndGet();
        int remaining = Math.max(0, rule.maxRequests() - current);
        response.setHeader("X-RateLimit-Limit", String.valueOf(rule.maxRequests()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(remaining));

        if (current > rule.maxRequests()) {
            long retryAfterSec = Math.max(1L, (rule.windowMs() - (now - counter.windowStartMs) + 999L) / 1000L);
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(retryAfterSec));
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write(
                    "{\"status\":429,\"code\":\"RATE_LIMIT_EXCEEDED\",\"message\":\"Too many requests. Please wait "
                            + retryAfterSec + " seconds and try again.\"}"
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private Rule resolveRule(String path, String method) {
        if ("/api/auth/send-otp".equals(path)) {
            return new Rule("auth_send_otp", 5, 5 * 60_000L);
        }
        if ("/api/auth/verify-otp".equals(path) || "/api/auth/google".equals(path)) {
            return new Rule("auth_verify", 15, 5 * 60_000L);
        }
        if ("/api/public/visitors/track".equals(path)) {
            return new Rule("visitor_track", 20, 60_000L);
        }
        if ("/api/public/visitors/subscribe".equals(path)) {
            return new Rule("visitor_subscribe", 5, 10 * 60_000L);
        }
        if ("/api/public/chat".equals(path)) {
            return new Rule("public_chat", 30, 60_000L);
        }
        if ("/api/contact".equals(path) && "POST".equalsIgnoreCase(method)) {
            return new Rule("contact_submit", 5, 10 * 60_000L);
        }
        return new Rule("api_general", 120, 60_000L);
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int comma = forwarded.indexOf(',');
            return (comma > 0 ? forwarded.substring(0, comma) : forwarded).trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    private void cleanupIfNeeded(long now) {
        if (now - lastCleanupMs < 5 * 60_000L) {
            return;
        }
        lastCleanupMs = now;
        long maxAgeMs = 15 * 60_000L;
        buckets.entrySet().removeIf(e -> (now - e.getValue().windowStartMs) > maxAgeMs);
    }
}
