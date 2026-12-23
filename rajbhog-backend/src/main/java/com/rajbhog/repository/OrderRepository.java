package com.rajbhog.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.rajbhog.entity.Order;
import com.rajbhog.entity.User;
import com.rajbhog.enums.OrderStatus;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByOrderNumber(String orderNumber);

    boolean existsByOrderNumber(String orderNumber);

    // Secure: uses User entity
    List<Order> findByUserOrderByCreatedAtDesc(User user);

    // Admin use (future)
    List<Order> findByOrderStatus(OrderStatus orderStatus);

    // Delivery partner queries
    List<Order> findByDeliveryBoyOrderByCreatedAtDesc(User deliveryBoy);
    long countByDeliveryBoy(User deliveryBoy);
    long countByDeliveryBoyAndOrderStatus(User deliveryBoy, OrderStatus status);
    long countByDeliveryBoyAndOrderStatusIn(User deliveryBoy, List<OrderStatus> statuses);

    // 24h auto-cancel scheduler query
    List<Order> findByOrderStatusInAndCreatedAtBefore(List<OrderStatus> statuses, LocalDateTime cutoff);
    
    long countByOrderStatus(OrderStatus status);
    
    List<Order> findAllByOrderByCreatedAtDesc();
    
    long countByUser(User user);

    long countByUserAndOrderStatus(User user, OrderStatus status);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.user = :user")
    Optional<BigDecimal> sumTotalAmountByUser(User user);


}
