package com.rajbhog.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rajbhog.entity.EmailCampaign;

public interface EmailCampaignRepository extends JpaRepository<EmailCampaign, Long> {
    List<EmailCampaign> findAllByOrderByCreatedAtDesc();
    List<EmailCampaign> findByStatusAndScheduledForLessThanEqual(String status, LocalDateTime now);
}
