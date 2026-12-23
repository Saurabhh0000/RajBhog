package com.rajbhog.controller.admin;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.response.StoreReviewResponse;
import com.rajbhog.service.StoreReviewService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/store-reviews")
@RequiredArgsConstructor
public class AdminStoreReviewController {

    private final StoreReviewService storeReviewService;

    @GetMapping
    public ResponseEntity<List<StoreReviewResponse>> getAll() {
        return ResponseEntity.ok(storeReviewService.getAllForAdmin());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<StoreReviewResponse> updateStatus(
            @PathVariable Long id,
            @RequestParam boolean approved) {
        return ResponseEntity.ok(storeReviewService.updateApproval(id, approved));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        storeReviewService.deleteStoreReview(id);
        return ResponseEntity.noContent().build();
    }
}
