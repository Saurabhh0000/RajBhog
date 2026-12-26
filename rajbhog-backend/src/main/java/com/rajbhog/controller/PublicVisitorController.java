package com.rajbhog.controller;

import java.time.LocalDateTime;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.VisitorSubscribeRequest;
import com.rajbhog.dto.request.VisitorTrackRequest;
import com.rajbhog.entity.VisitorLead;
import com.rajbhog.entity.VisitorVisit;
import com.rajbhog.repository.VisitorLeadRepository;
import com.rajbhog.repository.VisitorVisitRepository;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.WhatsAppService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/public/visitors")
@RequiredArgsConstructor
public class PublicVisitorController {

    private final VisitorVisitRepository visitorVisitRepository;
    private final VisitorLeadRepository visitorLeadRepository;
    private final EmailService emailService;
    private final WhatsAppService whatsAppService;

    @PostMapping("/track")
    public ResponseEntity<Map<String, Object>> trackVisit(
            @Valid @RequestBody(required = false) VisitorTrackRequest request,
            HttpServletRequest httpRequest
    ) {
        VisitorTrackRequest req = request != null ? request : new VisitorTrackRequest();
        String ipAddress = extractClientIp(httpRequest);
        String ua = httpRequest.getHeader("User-Agent");
        String deviceName = resolveDeviceName(req.getDeviceName(), ua);

        visitorVisitRepository.save(
                VisitorVisit.builder()
                        .visitorKey(trim(req.getVisitorKey(), 80))
                        .landingPage(trim(req.getLandingPage(), 200))
                        .referrer(trim(req.getReferrer(), 300))
                        .utmSource(trim(req.getUtmSource(), 120))
                        .utmMedium(trim(req.getUtmMedium(), 120))
                        .utmCampaign(trim(req.getUtmCampaign(), 120))
                        .deviceType(trim(req.getDeviceType(), 30))
                        .deviceName(trim(deviceName, 120))
                        .ipAddress(trim(ipAddress, 64))
                        .userAgent(trim(ua, 300))
                        .build()
        );
        return ResponseEntity.ok(Map.of("tracked", true));
    }

    @PostMapping("/subscribe")
    public ResponseEntity<Map<String, Object>> subscribeLead(
            @Valid @RequestBody VisitorSubscribeRequest request,
            HttpServletRequest httpRequest
    ) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        LocalDateTime now = LocalDateTime.now();
        String ipAddress = extractClientIp(httpRequest);
        String ua = httpRequest.getHeader("User-Agent");
        String deviceName = resolveDeviceName(request.getDeviceName(), ua);

        VisitorLead lead = visitorLeadRepository.findByEmailIgnoreCase(normalizedEmail)
                .map(existing -> {
                    if (request.getFullName() != null && !request.getFullName().isBlank()) {
                        existing.setFullName(request.getFullName().trim());
                    }
                    if (request.getPhoneNumber() != null && !request.getPhoneNumber().isBlank()) {
                        existing.setPhoneNumber(request.getPhoneNumber().trim());
                    }
                    if (request.getVisitorKey() != null && !request.getVisitorKey().isBlank()) {
                        existing.setVisitorKey(trim(request.getVisitorKey(), 80));
                    }
                    if (request.getSourcePage() != null && !request.getSourcePage().isBlank()) {
                        existing.setSourcePage(trim(request.getSourcePage(), 200));
                    }
                    if (request.getUtmSource() != null && !request.getUtmSource().isBlank()) {
                        existing.setUtmSource(trim(request.getUtmSource(), 120));
                    }
                    if (request.getUtmMedium() != null && !request.getUtmMedium().isBlank()) {
                        existing.setUtmMedium(trim(request.getUtmMedium(), 120));
                    }
                    if (request.getUtmCampaign() != null && !request.getUtmCampaign().isBlank()) {
                        existing.setUtmCampaign(trim(request.getUtmCampaign(), 120));
                    }
                    if (request.getDeviceType() != null && !request.getDeviceType().isBlank()) {
                        existing.setDeviceType(trim(request.getDeviceType(), 30));
                    }
                    existing.setDeviceName(trim(deviceName, 120));
                    existing.setIpAddress(trim(ipAddress, 64));
                    existing.setUserAgent(trim(ua, 300));
                    existing.setMarketingConsent(request.isMarketingConsent());
                    existing.setSubscribed(request.isMarketingConsent());
                    existing.setVisitCount(existing.getVisitCount() + 1);
                    existing.setLastVisitedAt(now);
                    return existing;
                })
                .orElseGet(() -> VisitorLead.builder()
                        .visitorKey(trim(request.getVisitorKey(), 80))
                        .email(normalizedEmail)
                        .fullName(trim(request.getFullName(), 100))
                        .phoneNumber(trim(request.getPhoneNumber(), 20))
                        .sourcePage(trim(request.getSourcePage(), 200))
                        .utmSource(trim(request.getUtmSource(), 120))
                        .utmMedium(trim(request.getUtmMedium(), 120))
                        .utmCampaign(trim(request.getUtmCampaign(), 120))
                        .referrer(trim(request.getReferrer(), 300))
                        .deviceType(trim(request.getDeviceType(), 30))
                        .deviceName(trim(deviceName, 120))
                        .ipAddress(trim(ipAddress, 64))
                        .userAgent(trim(ua, 300))
                        .marketingConsent(request.isMarketingConsent())
                        .subscribed(request.isMarketingConsent())
                        .welcomePromoSent(false)
                        .visitCount(1)
                        .lastVisitedAt(now)
                        .build());

        if (lead.isSubscribed() && !lead.isWelcomePromoSent()) {
            String recipientName = (lead.getFullName() != null && !lead.getFullName().isBlank())
                    ? lead.getFullName()
                    : "Friend";
            emailService.sendPromotionalCampaignEmail(
                    lead.getEmail(),
                    recipientName,
                    "OFFER",
                    "Welcome to RAJBHOG VIP Offers — Exclusive Deals Inside!",
                    "Welcome to RAJBHOG! Enjoy Fresh Kirana & Festive Savings",
                    "Thank you for visiting RAJBHOG! You're now on our VIP offers list for pure desi ghee, fresh staples, festival sales, and special member coupon codes delivered straight to your inbox.",
                    null,
                    "VIP VISITOR WELCOME"
            );
            if (lead.getPhoneNumber() != null && !lead.getPhoneNumber().isBlank()) {
                whatsAppService.sendWhatsAppMessage(
                        lead.getPhoneNumber(),
                        "Namaste " + recipientName + "! Welcome to RAJBHOG VIP Offers. Watch your inbox & WhatsApp for fresh grocery deals & festival discounts!"
                );
            }
            lead.setWelcomePromoSent(true);
        }

        visitorLeadRepository.save(lead);

        return ResponseEntity.ok(Map.of(
                "subscribed", true,
                "message", "You are subscribed! We've sent a welcome offer email to your inbox."
        ));
    }

    @GetMapping("/unsubscribe")
    public ResponseEntity<Map<String, Object>> unsubscribe(@RequestParam String email) {
        String normalized = email == null ? "" : email.trim().toLowerCase();
        visitorLeadRepository.findByEmailIgnoreCase(normalized).ifPresent(lead -> {
            lead.setSubscribed(false);
            lead.setMarketingConsent(false);
            visitorLeadRepository.save(lead);
        });
        return ResponseEntity.ok(Map.of(
                "unsubscribed", true,
                "message", "You have been unsubscribed from RAJBHOG promotional emails."
        ));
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
        return request.getRemoteAddr();
    }

    private String resolveDeviceName(String clientDeviceName, String userAgent) {
        if (clientDeviceName != null && !clientDeviceName.isBlank()) {
            return clientDeviceName.trim();
        }
        if (userAgent == null || userAgent.isBlank()) {
            return "Unknown Device";
        }
        String ua = userAgent.toLowerCase();
        String os = "Desktop";
        if (ua.contains("iphone")) os = "iPhone";
        else if (ua.contains("ipad")) os = "iPad";
        else if (ua.contains("android")) os = "Android";
        else if (ua.contains("mac os") || ua.contains("macintosh")) os = "macOS";
        else if (ua.contains("windows")) os = "Windows";
        else if (ua.contains("linux")) os = "Linux";

        String browser = "Browser";
        if (ua.contains("edg/")) browser = "Edge";
        else if (ua.contains("opr/") || ua.contains("opera")) browser = "Opera";
        else if (ua.contains("chrome/") && !ua.contains("edg/")) browser = "Chrome";
        else if (ua.contains("safari/") && !ua.contains("chrome/")) browser = "Safari";
        else if (ua.contains("firefox/")) browser = "Firefox";

        return os + " · " + browser;
    }

    private String trim(String val, int maxLen) {
        if (val == null || val.isBlank()) return null;
        String clean = val.trim();
        return clean.length() > maxLen ? clean.substring(0, maxLen) : clean;
    }
}
