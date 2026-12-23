package com.rajbhog.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rajbhog.entity.StoreReview;
import com.rajbhog.entity.User;

public interface StoreReviewRepository extends JpaRepository<StoreReview, Long> {

    boolean existsByUser(User user);

    Optional<StoreReview> findByUser(User user);

    List<StoreReview> findByApprovedTrueOrderByCreatedAtDesc();

    List<StoreReview> findAllByOrderByCreatedAtDesc();
}
