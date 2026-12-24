package com.rajbhog.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rajbhog.entity.DeliveryPayout;
import com.rajbhog.entity.User;

public interface DeliveryPayoutRepository extends JpaRepository<DeliveryPayout, Long> {

    List<DeliveryPayout> findByDeliveryBoyOrderByPaidAtDesc(User deliveryBoy);

    List<DeliveryPayout> findAllByOrderByPaidAtDesc();

    boolean existsByDeliveryBoyAndPeriodLabelAndPayoutType(User deliveryBoy, String periodLabel, String payoutType);
}
