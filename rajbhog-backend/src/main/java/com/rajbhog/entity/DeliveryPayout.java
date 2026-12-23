package com.rajbhog.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "delivery_payouts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeliveryPayout {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "delivery_boy_id", nullable = false)
    private User deliveryBoy;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 30)
    private String payoutType; // SALARY, INCENTIVE, BONUS, REIMBURSEMENT

    @Column(nullable = false, length = 30)
    private String paymentMethod; // BANK_TRANSFER, UPI, CASH

    @Column(nullable = false, length = 60)
    private String periodLabel; // e.g., "December 2026"

    @Column(length = 120)
    private String transactionRef;

    @Column(length = 300)
    private String notes;

    @Column(length = 160)
    private String paidBy;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime paidAt;
}
