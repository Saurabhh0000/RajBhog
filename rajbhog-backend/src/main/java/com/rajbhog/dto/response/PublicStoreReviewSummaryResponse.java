package com.rajbhog.dto.response;

import java.util.List;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PublicStoreReviewSummaryResponse {
    private double averageRating;
    private long totalReviews;
    private long fiveStarCount;
    private long fourStarCount;
    private long threeStarCount;
    private long twoStarCount;
    private long oneStarCount;
    private List<StoreReviewResponse> reviews;
}
