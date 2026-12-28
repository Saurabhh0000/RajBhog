package com.rajbhog.service.impl;

import java.util.List;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.config.CacheConfig;

import com.rajbhog.dto.request.StoreReviewRequest;
import com.rajbhog.dto.response.MyStoreReviewStatusResponse;
import com.rajbhog.dto.response.PublicStoreReviewSummaryResponse;
import com.rajbhog.dto.response.StoreReviewResponse;
import com.rajbhog.entity.StoreReview;
import com.rajbhog.entity.User;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.Role;
import com.rajbhog.exception.ApiException;
import com.rajbhog.exception.ResourceNotFoundException;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.StoreReviewRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.StoreReviewService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class StoreReviewServiceImpl implements StoreReviewService {

    private final StoreReviewRepository storeReviewRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = CacheConfig.CACHE_PUBLIC_STORE_REVIEWS)
    public PublicStoreReviewSummaryResponse getPublicSummary() {
        List<StoreReview> approved = storeReviewRepository.findByApprovedTrueOrderByCreatedAtDesc();
        long total = approved.size();
        long five = 0, four = 0, three = 0, two = 0, one = 0;
        long sum = 0;
        for (StoreReview r : approved) {
            int val = r.getRating() != null ? r.getRating() : 0;
            sum += val;
            if (val == 5) five++;
            else if (val == 4) four++;
            else if (val == 3) three++;
            else if (val == 2) two++;
            else if (val == 1) one++;
        }
        double avg = total > 0 ? Math.round(((double) sum / total) * 10.0) / 10.0 : 0.0;

        return PublicStoreReviewSummaryResponse.builder()
                .averageRating(avg)
                .totalReviews(total)
                .fiveStarCount(five)
                .fourStarCount(four)
                .threeStarCount(three)
                .twoStarCount(two)
                .oneStarCount(one)
                .reviews(approved.stream().map(this::mapPublic).toList())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public MyStoreReviewStatusResponse getMyStatus(String email) {
        User user = getUser(email);
        boolean eligible = orderRepository.countByUserAndOrderStatus(user, OrderStatus.DELIVERED) > 0;
        StoreReview existing = storeReviewRepository.findByUser(user).orElse(null);

        return MyStoreReviewStatusResponse.builder()
                .eligible(eligible)
                .hasReviewed(existing != null)
                .review(existing != null ? mapAdmin(existing) : null)
                .build();
    }

    @Override
    @CacheEvict(value = CacheConfig.CACHE_PUBLIC_STORE_REVIEWS, allEntries = true)
    public StoreReviewResponse submitStoreReview(String email, StoreReviewRequest request) {
        User user = getUser(email);

        if (orderRepository.countByUserAndOrderStatus(user, OrderStatus.DELIVERED) <= 0) {
            throw new ApiException("You can rate RAJBHOG after your first delivered order.");
        }
        if (storeReviewRepository.existsByUser(user)) {
            throw new ApiException("You have already submitted your RAJBHOG brand review.");
        }

        String note = request.getComment() != null && !request.getComment().isBlank()
                ? request.getComment().trim()
                : null;

        StoreReview saved = storeReviewRepository.save(
                StoreReview.builder()
                        .user(user)
                        .rating(request.getRating())
                        .comment(note)
                        .approved(true)
                        .build()
        );

        notificationService.notifyAdmins(
                "REVIEW_SUBMITTED",
                "New RAJBHOG Brand Review · " + request.getRating() + "★",
                (user.getFullName() != null && !user.getFullName().isBlank() ? user.getFullName() : user.getEmail())
                        + " rated RAJBHOG " + request.getRating() + "★.",
                "/admin/reviews"
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "STORE_REVIEW_UPDATED")
        );

        return mapAdmin(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StoreReviewResponse> getAllForAdmin() {
        return storeReviewRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::mapAdmin)
                .toList();
    }

    @Override
    @CacheEvict(value = CacheConfig.CACHE_PUBLIC_STORE_REVIEWS, allEntries = true)
    public StoreReviewResponse updateApproval(Long id, boolean approved) {
        StoreReview review = storeReviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RAJBHOG review not found."));
        review.setApproved(approved);
        StoreReview saved = storeReviewRepository.save(review);

        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "STORE_REVIEW_UPDATED")
        );
        return mapAdmin(saved);
    }

    @Override
    @CacheEvict(value = CacheConfig.CACHE_PUBLIC_STORE_REVIEWS, allEntries = true)
    public void deleteStoreReview(Long id) {
        StoreReview review = storeReviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RAJBHOG review not found."));
        storeReviewRepository.delete(review);
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "STORE_REVIEW_UPDATED")
        );
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }

    private StoreReviewResponse mapPublic(StoreReview r) {
        User u = r.getUser();
        String name = (u.getFullName() != null && !u.getFullName().isBlank())
                ? u.getFullName().trim()
                : "RAJBHOG Customer";
        return StoreReviewResponse.builder()
                .id(r.getId())
                .userName(name)
                .rating(r.getRating())
                .comment(r.getComment())
                .approved(r.isApproved())
                .createdAt(r.getCreatedAt())
                .build();
    }

    private StoreReviewResponse mapAdmin(StoreReview r) {
        User u = r.getUser();
        String name = (u.getFullName() != null && !u.getFullName().isBlank())
                ? u.getFullName().trim()
                : "RAJBHOG Customer";
        return StoreReviewResponse.builder()
                .id(r.getId())
                .userName(name)
                .userEmail(u.getEmail())
                .rating(r.getRating())
                .comment(r.getComment())
                .approved(r.isApproved())
                .createdAt(r.getCreatedAt())
                .build();
    }
}
