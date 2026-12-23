package com.rajbhog.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.response.CouponResponse;
import com.rajbhog.entity.Coupon;
import com.rajbhog.service.CouponService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/coupons")
@RequiredArgsConstructor
public class PublicCouponController {

    private final CouponService couponService;

    @GetMapping("/public-banners")
    public ResponseEntity<List<CouponResponse>> getPublicBannerCoupons() {
        List<CouponResponse> list = couponService.getPublicBannerCoupons()
                .stream()
                .map(this::map)
                .toList();
        return ResponseEntity.ok(list);
    }

    private CouponResponse map(Coupon c) {
        return CouponResponse.builder()
                .id(c.getId())
                .code(c.getCode())
                .discountType(c.getDiscountType())
                .discountValue(c.getDiscountValue())
                .minOrderAmount(c.getMinOrderAmount())
                .expiryAt(c.getExpiryAt())
                .maxUsage(c.getMaxUsage())
                .usedCount(c.getUsedCount())
                .isActive(c.getActive())
                .showBanner(c.getShowBanner())
                .bannerText(c.getBannerText())
                .userType(c.getUserType())
                .build();
    }
}
