package com.rajbhog.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "email_campaigns")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmailCampaign {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String campaignType; // OFFER, SALE, FESTIVAL, NEW_YEAR, WINBACK

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 200)
    private String subject;

    @Column(nullable = false, length = 1500)
    private String messageBody;

    @Column(length = 40)
    private String couponCode;

    @Column(length = 60)
    private String discountLabel;

    @Column(nullable = false)
    private boolean sendWhatsApp;

    @Column(nullable = false, length = 30)
    private String status; // SCHEDULED, SENT

    private LocalDateTime scheduledFor;

    private LocalDateTime sentAt;

    private Integer recipientCount;

    @Column(length = 160)
    private String createdBy;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
