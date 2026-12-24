package com.rajbhog.scheduler;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.entity.Order;
import com.rajbhog.entity.OrderItem;
import com.rajbhog.entity.ProductVariant;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentStatus;
import com.rajbhog.enums.Role;
import com.rajbhog.repository.OrderItemRepository;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.PaymentRepository;
import com.rajbhog.repository.ProductVariantRepository;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.WalletService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Automatically cancels orders that were not delivered within 24 hours of placement,
 * restores product variant stock, refunds PAID orders to the customer's wallet,
 * and keeps Order + Payment statuses strictly in sync.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class OrderAutoCancelScheduler {

    private static final List<OrderStatus> UNDELIVERED_STATUSES = List.of(
            OrderStatus.PLACED,
            OrderStatus.CONFIRMED,
            OrderStatus.PACKED,
            OrderStatus.OUT_FOR_DELIVERY
    );

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final PaymentRepository paymentRepository;
    private final ProductVariantRepository productVariantRepository;
    private final WalletService walletService;
    private final NotificationService notificationService;

    @Scheduled(fixedRate = 30 * 60 * 1000L, initialDelay = 60 * 1000L)
    @Transactional
    public void autoCancelUndeliveredOrders() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);
        List<Order> staleOrders = orderRepository
                .findByOrderStatusInAndCreatedAtBefore(UNDELIVERED_STATUSES, cutoff);

        if (staleOrders.isEmpty()) {
            return;
        }

        log.info("Auto-cancelling {} undelivered order(s) older than 24h", staleOrders.size());

        for (Order order : staleOrders) {
            try {
                BigDecimal walletUsed = resolveWalletUsed(order);
                BigDecimal paidGatewayAmount = (order.getPaymentStatus() == PaymentStatus.PAID && order.getFinalAmount() != null)
                        ? order.getFinalAmount()
                        : BigDecimal.ZERO;
                BigDecimal refundAmount = walletUsed.add(paidGatewayAmount).setScale(2, RoundingMode.HALF_UP);
                boolean refunded = false;

                if (refundAmount.compareTo(BigDecimal.ZERO) > 0) {
                    walletService.creditWallet(
                            order.getUser(),
                            refundAmount,
                            "AUTO_CANCEL_REFUND_" + order.getOrderNumber()
                    );

                    order.setPaymentStatus(PaymentStatus.REFUNDED);
                    paymentRepository.findByOrder(order).ifPresent(payment -> {
                        payment.setPaymentStatus(PaymentStatus.REFUNDED);
                        paymentRepository.save(payment);
                    });
                    refunded = true;
                }

                // Restore stock for auto-cancelled items
                List<OrderItem> items = orderItemRepository.findByOrder(order);
                for (OrderItem item : items) {
                    ProductVariant variant = item.getProductVariant();
                    if (variant != null) {
                        variant.setStock(variant.getStock() + item.getQuantity());
                        productVariantRepository.save(variant);
                    }
                }

                order.setOrderStatus(OrderStatus.CANCELLED);
                order.setCancellationCharge(BigDecimal.ZERO);
                order.setRefundAmount(refundAmount);
                orderRepository.save(order);

                String refundNote = refunded
                        ? " ₹" + refundAmount.toPlainString() + " has been refunded to your wallet."
                        : "";

                notificationService.notifyUser(
                        order.getUser().getEmail(),
                        Role.CUSTOMER,
                        "ORDER_STATUS",
                        "Order Auto-Cancelled · #" + order.getOrderNumber(),
                        "This order was not delivered within 24 hours and has been automatically cancelled." + refundNote,
                        "/user/orders/" + order.getOrderNumber()
                );
                notificationService.notifyAdmins(
                        "ORDER_STATUS",
                        "Auto-Cancelled (24h) · #" + order.getOrderNumber(),
                        "Order #" + order.getOrderNumber() + " exceeded 24h without delivery and was auto-cancelled.",
                        "/admin/orders"
                );
            } catch (Exception ex) {
                log.error("Failed to auto-cancel order {}: {}", order.getOrderNumber(), ex.getMessage());
            }
        }
    }

    private BigDecimal resolveWalletUsed(Order order) {
        if (order.getWalletUsed() != null && order.getWalletUsed().compareTo(BigDecimal.ZERO) > 0) {
            return order.getWalletUsed();
        }
        BigDecimal total = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal delivery = order.getDeliveryCharge() != null ? order.getDeliveryCharge() : BigDecimal.ZERO;
        BigDecimal discount = order.getDiscount() != null ? order.getDiscount() : BigDecimal.ZERO;
        BigDecimal finalAmt = order.getFinalAmount() != null ? order.getFinalAmount() : BigDecimal.ZERO;
        return total.add(delivery).subtract(discount).subtract(finalAmt).max(BigDecimal.ZERO);
    }
}
