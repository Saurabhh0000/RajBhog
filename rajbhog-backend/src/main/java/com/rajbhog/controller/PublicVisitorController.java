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

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/public/visitors")
@RequiredArgsConstructor
public class PublicVisitorController {

    private final VisitorVisitRepository visitorVisitRepository;
    private final VisitorLeadRepository visitorLeadRepository;

    @PostMapping("/track")
    public ResponseEntity<Map<String, Object>> trackVisit(
            @Valid @RequestBody(required = false) VisitorTrackRequest request
    ) {
        VisitorTrackRequest req = request != null ? request : new VisitorTrackRequest();
        visitorVisitRepository.save(
                VisitorVisit.builder()
                        .visitorKey(trim(req.getVisitorKey(), 80))
                        .landingPage(trim(req.getLandingPage(), 200))
                        .referrer(trim(req.getReferrer(), 300))
                        .utmSource(trim(req.getUtmSource(), 120))
                        .utmMedium(trim(req.getUtmMedium(), 120))
                        .utmCampaign(trim(req.getUtmCampaign(), 120))
                        .deviceType(trim(req.getDeviceType(), 30))
                        .build()
        );
        return ResponseEntity.ok(Map.of("tracked", true));
    }

    @PostMapping("/subscribe")
    public ResponseEntity<Map<String, Object>> subscribeLead(
            @Valid @RequestBody VisitorSubscribeRequest request
    ) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        LocalDateTime now = LocalDateTime.now();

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
                        .marketingConsent(request.isMarketingConsent())
                        .subscribed(request.isMarketingConsent())
                        .visitCount(1)
                        .lastVisitedAt(now)
                        .build());

        visitorLeadRepository.save(lead);

        return ResponseEntity.ok(Map.of(
                "subscribed", true,
                "message", "You are subscribed! Watch your inbox for exclusive RAJBHOG offers."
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

    private String trim(String val, int maxLen) {
        if (val == null || val.isBlank()) return null;
        String clean = val.trim();
        return clean.length() > maxLen ? clean.substring(0, maxLen) : clean;
    }
}
