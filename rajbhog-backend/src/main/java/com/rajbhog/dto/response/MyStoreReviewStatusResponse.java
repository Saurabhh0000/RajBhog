package com.rajbhog.dto.response;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class MyStoreReviewStatusResponse {
    private boolean eligible;
    private boolean hasReviewed;
    private StoreReviewResponse review;
}
