package com.rajbhog.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "visitor_leads")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VisitorLead {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 80)
    private String visitorKey;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(length = 100)
    private String fullName;

    @Column(length = 20)
    private String phoneNumber;

    @Column(length = 200)
    private String sourcePage;

    @Column(length = 120)
    private String utmSource;

    @Column(length = 120)
    private String utmMedium;

    @Column(length = 120)
    private String utmCampaign;

    @Column(length = 300)
    private String referrer;

    @Column(length = 30)
    private String deviceType;

    @Column(length = 120)
    private String deviceName;

    @Column(length = 64)
    private String ipAddress;

    @Column(length = 300)
    private String userAgent;

    @Builder.Default
    @Column(nullable = false)
    private boolean welcomePromoSent = false;

    @Builder.Default
    @Column(nullable = false)
    private boolean marketingConsent = true;

    @Builder.Default
    @Column(nullable = false)
    private boolean subscribed = true;

    @Builder.Default
    @Column(nullable = false)
    private int visitCount = 1;

    private LocalDateTime lastVisitedAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
        if (lastVisitedAt == null) lastVisitedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
