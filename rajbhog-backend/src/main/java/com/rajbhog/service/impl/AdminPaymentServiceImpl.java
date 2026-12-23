package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.request.UpdatePaymentStatusRequest;
import com.rajbhog.dto.response.AdminPaymentResponse;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.Payment;
import com.rajbhog.entity.UserPhone;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentStatus;
import com.rajbhog.enums.Role;
import com.rajbhog.exception.OrderException;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.PaymentRepository;
import com.rajbhog.repository.UserPhoneRepository;
import com.rajbhog.service.AdminPaymentService;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.WalletService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminPaymentServiceImpl implements AdminPaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final UserPhoneRepository userPhoneRepository;
    private final WalletService walletService;
    private final NotificationService notificationService;

    @Override
    public List<AdminPaymentResponse> getAllPayments() {

        return paymentRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::map)
                .toList();
    }

    @Override
    public AdminPaymentResponse getPaymentByOrder(String orderNumber) {

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        Payment payment = paymentRepository.findByOrder(order)
                .orElseThrow(() -> new OrderException("Payment not found"));

        return map(payment);
    }

    @Override
    public void updatePaymentStatus(String orderNumber, UpdatePaymentStatusRequest request) {

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        Payment payment = paymentRepository.findByOrder(order)
                .orElseThrow(() -> new OrderException("Payment not found"));

        PaymentStatus currentStatus = payment.getPaymentStatus();
        PaymentStatus newStatus = request.getPaymentStatus();

        if (newStatus == null) {
            throw new OrderException("Payment status is required.");
        }

        if (currentStatus == PaymentStatus.REFUNDED) {
            throw new OrderException("Refunded payment cannot be modified.");
        }

        if (currentStatus == newStatus) {
            return;
        }

        String noteMessage;

        // ── REFUND FLOW (Order + Payment + Wallet kept 100% in sync) ──
        if (newStatus == PaymentStatus.REFUNDED) {
            if (order.getOrderStatus() == OrderStatus.RETURN_REQUESTED
                    || order.getOrderStatus() == OrderStatus.RETURN_APPROVED
                    || order.getOrderStatus() == OrderStatus.PICKUP_SCHEDULED
                    || order.getOrderStatus() == OrderStatus.RETURN_PICKED_UP) {
                throw new OrderException("Refund is processed automatically only after return Quality Check passes.");
            }
            if (order.getOrderStatus() == OrderStatus.QC_FAILED) {
                throw new OrderException("Quality check failed for this return. Refunds are not allowed.");
            }
            if (currentStatus != PaymentStatus.PAID) {
                throw new OrderException("Only PAID orders can be refunded.");
            }
            if (order.getPaymentStatus() == PaymentStatus.REFUNDED) {
                throw new OrderException("This order has already been refunded.");
            }

            BigDecimal refundAmount = (order.getRefundAmount() != null
                    && order.getRefundAmount().compareTo(BigDecimal.ZERO) > 0)
                    ? order.getRefundAmount()
                    : payment.getAmount();

            if (refundAmount == null || refundAmount.compareTo(BigDecimal.ZERO) <= 0) {
                throw new OrderException("Invalid refund amount for this order.");
            }

            walletService.creditWallet(
                    order.getUser(),
                    refundAmount,
                    "REFUND_ORDER_" + order.getOrderNumber()
            );

            order.setRefundAmount(refundAmount);
            if (order.getOrderStatus() != OrderStatus.CANCELLED
                    && order.getOrderStatus() != OrderStatus.QC_PASSED) {
                order.setOrderStatus(OrderStatus.CANCELLED);
            }
            noteMessage = "₹" + refundAmount.setScale(2, java.math.RoundingMode.HALF_UP).toPlainString()
                    + " has been refunded to your RAJBHOG wallet for order #" + order.getOrderNumber() + ".";
        } else if (newStatus == PaymentStatus.PAID) {
            if (order.getOrderStatus() == OrderStatus.CANCELLED) {
                throw new OrderException("Cannot mark a cancelled order as PAID.");
            }
            // Only advance PLACED -> CONFIRMED; never downgrade PACKED / OUT_FOR_DELIVERY / DELIVERED
            if (order.getOrderStatus() == OrderStatus.PLACED) {
                order.setOrderStatus(OrderStatus.CONFIRMED);
            }
            noteMessage = "Payment of ₹" + payment.getAmount() + " for order #" + order.getOrderNumber() + " has been marked PAID.";
        } else {
            noteMessage = "Payment status for your order #" + order.getOrderNumber() + " has been updated to " + newStatus.name() + ".";
        }

        payment.setPaymentStatus(newStatus);
        order.setPaymentStatus(newStatus);

        paymentRepository.save(payment);
        orderRepository.save(order);

        notificationService.notifyUser(
                order.getUser().getEmail(),
                Role.CUSTOMER,
                "PAYMENT_UPDATED",
                "Payment " + newStatus.name() + " · #" + order.getOrderNumber(),
                noteMessage,
                "/user/orders/" + order.getOrderNumber()
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "PAYMENT_UPDATED", "orderNumber", order.getOrderNumber())
        );
        if (order.getDeliveryBoy() != null) {
            notificationService.sendDirectEvent(
                    order.getDeliveryBoy().getEmail(),
                    "live_sync",
                    java.util.Map.of("type", "PAYMENT_UPDATED", "orderNumber", order.getOrderNumber())
            );
        }
    }

    // 🔁 Mapper
    private AdminPaymentResponse map(Payment p) {
        Order o = p.getOrder();
        String phone = userPhoneRepository.findByUserAndIsPrimaryTrue(o.getUser())
                .map(UserPhone::getPhoneNumber)
                .orElseGet(() -> userPhoneRepository.findByUser(o.getUser()).stream()
                        .findFirst()
                        .map(UserPhone::getPhoneNumber)
                        .orElse(null));

        return AdminPaymentResponse.builder()
                .orderNumber(o.getOrderNumber())
                .customerName(o.getUser().getFullName())
                .customerEmail(o.getUser().getEmail())
                .customerPhone(phone)
                .orderStatus(o.getOrderStatus())
                .paymentMethod(p.getPaymentMethod())
                .paymentStatus(p.getPaymentStatus())
                .amount(p.getAmount())
                .refundAmount(o.getRefundAmount())
                .transactionId(p.getTransactionId())
                .createdAt(p.getCreatedAt())
                .build();
    }
}
