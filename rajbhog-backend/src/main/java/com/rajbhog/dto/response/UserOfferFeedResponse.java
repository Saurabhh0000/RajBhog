package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.util.List;

import com.rajbhog.enums.UserType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserOfferFeedResponse {
    private UserType segment;
    private long totalOrders;
    private BigDecimal totalSpent;
    private List<CouponResponse> bannerCoupons;
    private List<CouponResponse> popupCoupons;
}
