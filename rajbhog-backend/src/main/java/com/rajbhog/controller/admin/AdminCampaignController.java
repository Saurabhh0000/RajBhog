package com.rajbhog.controller.admin;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.CampaignRequest;
import com.rajbhog.dto.response.RetentionRunSummaryResponse;
import com.rajbhog.entity.EmailCampaign;
import com.rajbhog.repository.VisitorLeadRepository;
import com.rajbhog.repository.VisitorVisitRepository;
import com.rajbhog.service.RetentionCampaignService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/campaigns")
@RequiredArgsConstructor
public class AdminCampaignController {

    private final RetentionCampaignService retentionCampaignService;
    private final VisitorLeadRepository visitorLeadRepository;
    private final VisitorVisitRepository visitorVisitRepository;

    @GetMapping
    public ResponseEntity<List<EmailCampaign>> getAllCampaigns() {
        return ResponseEntity.ok(retentionCampaignService.getAllCampaigns());
    }

    @GetMapping("/leads")
    public ResponseEntity<Map<String, Object>> getVisitorMarketingSummary() {
        return ResponseEntity.ok(Map.of(
                "totalVisits", visitorVisitRepository.count(),
                "subscribedLeadsCount", visitorLeadRepository.countBySubscribedTrue(),
                "leads", visitorLeadRepository.findAllByOrderByCreatedAtDesc(),
                "recentVisits", visitorVisitRepository.findTop50ByOrderByVisitedAtDesc()
        ));
    }

    @PostMapping
    public ResponseEntity<EmailCampaign> createOrSendCampaign(
            @Valid @RequestBody CampaignRequest request,
            Authentication auth
    ) {
        String adminEmail = auth != null ? auth.getName() : "Store Admin";
        return ResponseEntity.ok(retentionCampaignService.createOrSendCampaign(request, adminEmail));
    }

    @PostMapping("/run-retention")
    public ResponseEntity<RetentionRunSummaryResponse> runRetentionNow() {
        return ResponseEntity.ok(retentionCampaignService.runAutomatedRetentionCycle());
    }
}
