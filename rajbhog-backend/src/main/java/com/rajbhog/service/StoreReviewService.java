package com.rajbhog.service;

import java.util.List;

import com.rajbhog.dto.request.StoreReviewRequest;
import com.rajbhog.dto.response.MyStoreReviewStatusResponse;
import com.rajbhog.dto.response.PublicStoreReviewSummaryResponse;
import com.rajbhog.dto.response.StoreReviewResponse;

public interface StoreReviewService {

    PublicStoreReviewSummaryResponse getPublicSummary();

    MyStoreReviewStatusResponse getMyStatus(String email);

    StoreReviewResponse submitStoreReview(String email, StoreReviewRequest request);

    List<StoreReviewResponse> getAllForAdmin();

    StoreReviewResponse updateApproval(Long id, boolean approved);

    void deleteStoreReview(Long id);
}
