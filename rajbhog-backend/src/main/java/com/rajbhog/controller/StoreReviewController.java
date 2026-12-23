package com.rajbhog.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.StoreReviewRequest;
import com.rajbhog.dto.response.MyStoreReviewStatusResponse;
import com.rajbhog.dto.response.PublicStoreReviewSummaryResponse;
import com.rajbhog.dto.response.StoreReviewResponse;
import com.rajbhog.service.StoreReviewService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/store-reviews")
@RequiredArgsConstructor
public class StoreReviewController {

    private final StoreReviewService storeReviewService;

    @GetMapping("/public")
    public ResponseEntity<PublicStoreReviewSummaryResponse> getPublicReviews() {
        return ResponseEntity.ok(storeReviewService.getPublicSummary());
    }

    @GetMapping("/my-status")
    public ResponseEntity<MyStoreReviewStatusResponse> getMyStatus(Authentication auth) {
        return ResponseEntity.ok(storeReviewService.getMyStatus(auth.getName()));
    }

    @PostMapping
    public ResponseEntity<StoreReviewResponse> submitReview(
            Authentication auth,
            @Valid @RequestBody StoreReviewRequest request) {
        return ResponseEntity.ok(storeReviewService.submitStoreReview(auth.getName(), request));
    }
}
