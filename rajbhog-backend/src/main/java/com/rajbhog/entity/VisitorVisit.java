package com.rajbhog.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "visitor_visits")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VisitorVisit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 80)
    private String visitorKey;

    @Column(length = 200)
    private String landingPage;

    @Column(length = 300)
    private String referrer;

    @Column(length = 120)
    private String utmSource;

    @Column(length = 120)
    private String utmMedium;

    @Column(length = 120)
    private String utmCampaign;

    @Column(length = 30)
    private String deviceType;

    @Column(length = 120)
    private String deviceName;

    @Column(length = 64)
    private String ipAddress;

    @Column(length = 300)
    private String userAgent;

    private LocalDateTime visitedAt;

    @PrePersist
    protected void onCreate() {
        if (visitedAt == null) {
            visitedAt = LocalDateTime.now();
        }
    }
}
