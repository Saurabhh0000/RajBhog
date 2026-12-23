package com.rajbhog.dto.response;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class StoreReviewResponse {
    private Long id;
    private String userName;
    private String userEmail;
    private Integer rating;
    private String comment;
    private boolean approved;
    private LocalDateTime createdAt;
}
