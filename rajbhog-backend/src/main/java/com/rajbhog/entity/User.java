package com.rajbhog.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

import com.rajbhog.enums.Role;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(nullable = false)
    private boolean isVerified = false;

    @Column(columnDefinition = "boolean default true")
    private Boolean active = true;

    // ── Delivery Partner Profile, Live Location & Salary Fields ──
    @Column(columnDefinition = "boolean default false")
    private Boolean onDuty = false;

    @Column(length = 40)
    private String vehicleType; // BIKE, SCOOTER, EV, BICYCLE, VAN

    @Column(length = 30)
    private String vehicleNumber;

    @Column(length = 40)
    private String drivingLicenseNumber;

    @Column(length = 120)
    private String emergencyContactName;

    @Column(length = 20)
    private String emergencyContactPhone;

    // Bank / UPI payout info for salary
    @Column(length = 120)
    private String bankAccountHolder;

    @Column(length = 120)
    private String bankName;

    @Column(length = 40)
    private String bankAccountNumber;

    @Column(length = 20)
    private String bankIfsc;

    @Column(length = 120)
    private String upiId;

    // Salary structure (managed by ADMIN only)
    @Column(precision = 10, scale = 2)
    private BigDecimal monthlySalary;

    @Column(precision = 10, scale = 2)
    private BigDecimal perDeliveryIncentive;

    private LocalDateTime lastSalaryHikeAt;

    // Live GPS coordinates
    private Double currentLatitude;
    private Double currentLongitude;
    private LocalDateTime lastLocationAt;

    private LocalDateTime lastLoginAt;
    private LocalDateTime lastReengagementSentAt;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    public boolean isActiveAccount() {
        return !Boolean.FALSE.equals(this.active);
    }

    public boolean isOnDutyNow() {
        return Boolean.TRUE.equals(this.onDuty);
    }
}
