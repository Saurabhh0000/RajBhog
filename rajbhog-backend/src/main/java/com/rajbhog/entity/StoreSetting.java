package com.rajbhog.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "store_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StoreSetting {

    public static final long SINGLETON_ID = 1L;

    @Id
    private Long id;

    @Column(nullable = false, length = 120)
    private String storeName;

    @Column(length = 200)
    private String tagline;

    @Column(nullable = false, length = 160)
    private String supportEmail;

    @Column(length = 40)
    private String phone;

    @Column(length = 400)
    private String address;

    @Column(length = 160)
    private String hours;

    @Column(nullable = false)
    private Integer freeDeliveryThreshold;

    @Column(nullable = false)
    private Integer deliveryFee;

    @Column(length = 160)
    private String deliveryWindow;

    @Column(nullable = false)
    private boolean enableCod;

    @Column(nullable = false)
    private boolean enableOnline;

    @Column(nullable = false)
    private boolean maintenanceMode;

    @Column
    private Boolean enforceServiceHours;

    @Column(length = 10)
    private String serviceStartTime;

    @Column(length = 10)
    private String serviceEndTime;

    @Column(nullable = false)
    private boolean notifyOrders;

    @Column(nullable = false)
    private boolean notifyReturns;

    @Column(nullable = false)
    private boolean notifyContacts;

    @Column(nullable = false)
    private Integer lowStockThreshold;

    @Column(length = 160)
    private String updatedBy;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
