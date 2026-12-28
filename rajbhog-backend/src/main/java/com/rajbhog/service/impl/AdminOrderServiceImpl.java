package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.request.UpdateOrderStatusRequest;
import com.rajbhog.dto.response.AdminOrderResponse;
import com.rajbhog.dto.response.OrderEmailDto;
import com.rajbhog.dto.response.OrderItemResponse;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.OrderItem;
import com.rajbhog.entity.Payment;
import com.rajbhog.entity.UserPhone;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentStatus;
import com.rajbhog.enums.Role;
import com.rajbhog.exception.OrderException;
import com.rajbhog.repository.OrderItemRepository;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.PaymentRepository;
import com.rajbhog.repository.UserPhoneRepository;
import com.rajbhog.service.AdminOrderService;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.WalletService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminOrderServiceImpl implements AdminOrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final PaymentRepository paymentRepository;
    private final UserPhoneRepository userPhoneRepository;
    private final EmailService emailService;
    private final WalletService walletService;
    private final NotificationService notificationService;

    @Override
    public List<AdminOrderResponse> getAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::map)
                .toList();
    }

    @Override
    public AdminOrderResponse getOrderByOrderNumber(String orderNumber) {

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        return map(order);
    }
    @Override
    public void handleReturn(String orderNumber, OrderStatus status) {
        updateReturnWorkflow(orderNumber, status, null);
    }

    @Override
    public void updateReturnWorkflow(String orderNumber, OrderStatus status, String notes) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        OrderStatus current = order.getOrderStatus();
        String actor = SecurityContextHolder.getContext().getAuthentication() != null
                ? SecurityContextHolder.getContext().getAuthentication().getName()
                : "Store Team";
        String cleanNotes = (notes != null && !notes.isBlank()) ? notes.trim() : null;

        String notifTitle;
        String notifMsg;

        switch (status) {
            case RETURN_APPROVED -> {
                if (current != OrderStatus.RETURN_REQUESTED) {
                    throw new OrderException("Only RETURN REQUESTED orders can be approved.");
                }
                // IMPORTANT: Do NOT refund yet — refund happens ONLY after Quality Check passes!
                order.setOrderStatus(OrderStatus.RETURN_APPROVED);
                notifTitle = "Return Approved · #" + order.getOrderNumber();
                notifMsg = "Your return request is approved! Pickup will be scheduled shortly. Refund will be credited to your wallet once quality check passes.";
            }
            case RETURN_REJECTED -> {
                if (current != OrderStatus.RETURN_REQUESTED) {
                    throw new OrderException("Only RETURN REQUESTED orders can be rejected.");
                }
                order.setOrderStatus(OrderStatus.RETURN_REJECTED);
                if (cleanNotes != null) order.setQcNotes(cleanNotes);
                notifTitle = "Return Rejected · #" + order.getOrderNumber();
                notifMsg = cleanNotes != null
                        ? "Your return request could not be approved: " + cleanNotes
                        : "Your return request could not be approved. Contact support for details.";
            }
            case PICKUP_SCHEDULED -> {
                if (current != OrderStatus.RETURN_APPROVED) {
                    throw new OrderException("Approve the return before scheduling pickup.");
                }
                order.setOrderStatus(OrderStatus.PICKUP_SCHEDULED);
                order.setPickupScheduledAt(LocalDateTime.now());
                notifTitle = "Pickup Scheduled · #" + order.getOrderNumber();
                notifMsg = "Our delivery partner will pick up your return item(s) and perform a quick quality check.";
            }
            case RETURN_PICKED_UP -> {
                if (current != OrderStatus.PICKUP_SCHEDULED) {
                    throw new OrderException("Schedule pickup before marking item picked up.");
                }
                order.setOrderStatus(OrderStatus.RETURN_PICKED_UP);
                notifTitle = "Return Picked Up · #" + order.getOrderNumber();
                notifMsg = "Your item has been picked up and sent to the store for final quality check.";
            }
            case QC_PASSED -> {
                if (current != OrderStatus.PICKUP_SCHEDULED && current != OrderStatus.RETURN_PICKED_UP) {
                    throw new OrderException("Quality check can only be recorded after pickup is scheduled or picked up.");
                }
                Payment payment = paymentRepository.findByOrder(order).orElse(null);
                if (order.getPaymentStatus() == PaymentStatus.REFUNDED
                        || (payment != null && payment.getPaymentStatus() == PaymentStatus.REFUNDED)) {
                    throw new OrderException("This order has already been refunded.");
                }

                order.setOrderStatus(OrderStatus.QC_PASSED);
                order.setQcCheckedAt(LocalDateTime.now());
                order.setQcCheckedBy(actor);
                order.setQcNotes(cleanNotes != null ? cleanNotes : "Quality check passed.");

                BigDecimal refundAmount = (order.getRefundAmount() != null
                        && order.getRefundAmount().compareTo(BigDecimal.ZERO) > 0)
                        ? order.getRefundAmount()
                        : order.getFinalAmount();
                BigDecimal formatted = refundAmount != null
                        ? refundAmount.setScale(2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO;

                if (order.getPaymentStatus() == PaymentStatus.PAID
                        || (payment != null && payment.getPaymentStatus() == PaymentStatus.PAID)) {
                    if (formatted.compareTo(BigDecimal.ZERO) > 0) {
                        walletService.creditWallet(
                                order.getUser(),
                                formatted,
                                "QC_REFUND_" + order.getOrderNumber()
                        );
                    }
                    order.setPaymentStatus(PaymentStatus.REFUNDED);
                    order.setRefundAmount(formatted);
                    if (payment != null) {
                        payment.setPaymentStatus(PaymentStatus.REFUNDED);
                        paymentRepository.save(payment);
                    }
                    notifTitle = "Quality Check Passed & Refunded · #" + order.getOrderNumber();
                    notifMsg = "Great news! Your returned item passed quality check and ₹"
                            + formatted.toPlainString() + " has been credited to your RAJBHOG wallet.";
                } else {
                    notifTitle = "Quality Check Passed · #" + order.getOrderNumber();
                    notifMsg = "Your returned item passed quality check. No online refund was due for this unpaid order.";
                }
            }
            case QC_FAILED -> {
                if (current != OrderStatus.PICKUP_SCHEDULED && current != OrderStatus.RETURN_PICKED_UP) {
                    throw new OrderException("Quality check can only be recorded after pickup is scheduled or picked up.");
                }
                order.setOrderStatus(OrderStatus.QC_FAILED);
                order.setQcCheckedAt(LocalDateTime.now());
                order.setQcCheckedBy(actor);
                order.setQcNotes(cleanNotes != null ? cleanNotes : "Item did not meet return quality standards.");
                notifTitle = "Quality Check Failed · #" + order.getOrderNumber();
                notifMsg = "Your returned item failed quality check, so no refund could be processed."
                        + (cleanNotes != null ? " Note: " + cleanNotes : "");
            }
            default -> throw new OrderException("Unsupported return workflow transition: " + status);
        }

        orderRepository.save(order);
        notificationService.notifyUser(
                order.getUser().getEmail(),
                Role.CUSTOMER,
                "ORDER_STATUS",
                notifTitle,
                notifMsg,
                "/user/orders/" + order.getOrderNumber()
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "ORDER_STATUS", "orderNumber", order.getOrderNumber())
        );
        if (order.getDeliveryBoy() != null) {
            notificationService.sendDirectEvent(
                    order.getDeliveryBoy().getEmail(),
                    "live_sync",
                    java.util.Map.of("type", "ORDER_STATUS", "orderNumber", order.getOrderNumber())
            );
        }
    }

    @Override
    public void updateOrderStatus(String orderNumber, UpdateOrderStatusRequest request) {

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        OrderStatus newStatus = request.getOrderStatus();

        // Delegate return & QC transitions through the unified workflow
        if (newStatus == OrderStatus.RETURN_APPROVED
                || newStatus == OrderStatus.RETURN_REJECTED
                || newStatus == OrderStatus.PICKUP_SCHEDULED
                || newStatus == OrderStatus.RETURN_PICKED_UP
                || newStatus == OrderStatus.QC_PASSED
                || newStatus == OrderStatus.QC_FAILED) {
            updateReturnWorkflow(orderNumber, newStatus, null);
            return;
        }

        // Cannot change terminal orders
        if (order.getOrderStatus() == OrderStatus.CANCELLED ||
            order.getOrderStatus() == OrderStatus.DELIVERED ||
            order.getOrderStatus() == OrderStatus.QC_PASSED ||
            order.getOrderStatus() == OrderStatus.QC_FAILED ||
            order.getOrderStatus() == OrderStatus.RETURN_REJECTED) {
            throw new OrderException(
                "Orders marked as " + order.getOrderStatus().name().replace('_', ' ') + " cannot be changed."
            );
        }
        
        if (request.getOrderStatus() == OrderStatus.DELIVERED) {
            order.setDeliveredAt(LocalDateTime.now()); // 🔥 REQUIRED
        }

        if (newStatus == OrderStatus.OUT_FOR_DELIVERY) {
            if (order.getDeliveryBoy() == null) {
                throw new OrderException(
                        "Please assign a delivery rider first before marking the order Out for Delivery.");
            }
            if (!order.getDeliveryBoy().isActiveAccount() || !order.getDeliveryBoy().isOnDutyNow()) {
                String riderName = order.getDeliveryBoy().getFullName() != null
                        ? order.getDeliveryBoy().getFullName()
                        : "Assigned delivery partner";
                throw new OrderException(
                        riderName + " is currently offline. Please assign an online (On Duty) rider before marking Out for Delivery.");
            }
        }

        String generatedOtp = null;
        if (newStatus == OrderStatus.OUT_FOR_DELIVERY
                && (order.getDeliveryOtp() == null || order.getDeliveryOtp().isBlank())) {
            generatedOtp = com.rajbhog.util.RiderPerformanceHelper.generateDeliveryOtp();
            order.setDeliveryOtp(generatedOtp);
            order.setDeliveryOtpGeneratedAt(LocalDateTime.now());
        }

        order.setOrderStatus(newStatus);
        
     // 🔥 ADD THIS BLOCK
     if (newStatus == OrderStatus.DELIVERED) {

         order.setDeliveredAt(LocalDateTime.now()); // ✅ IMPORTANT

         List<OrderItem> items = orderItemRepository.findByOrder(order);

         String txnId = paymentRepository.findByOrder(order)
                 .map(Payment::getTransactionId)
                 .filter(id -> id != null && !id.isBlank())
                 .orElse("N/A");

         OrderEmailDto dto = OrderEmailDto.builder()
                 .orderNumber(order.getOrderNumber())
                 .customerName(order.getUser().getFullName())
                 .customerEmail(order.getUser().getEmail())
                 .transactionId(txnId)
                 .address(order.getDeliveryAddress())
                 .total(order.getFinalAmount())
                 .subtotal(order.getTotalAmount())
                 .delivery(order.getDeliveryCharge())
                 .discount(order.getDiscount())
                 .paymentMethod(order.getPaymentMethod())
                 .paymentStatus(order.getPaymentStatus())
                 .orderStatus(order.getOrderStatus())
                 .items(items.stream().map(i ->
                         OrderEmailDto.Item.builder()
                                 .name(i.getProductName())
                                 .unit(i.getUnit())
                                 .quantity(i.getQuantity())
                                 .price(i.getTotalPrice())
                                 .build()
                 ).toList())
                 .build();

         emailService.sendOrderDeliveredEmail(dto);
     }
     orderRepository.save(order);

     notificationService.notifyUser(
             order.getUser().getEmail(),
             Role.CUSTOMER,
             "ORDER_STATUS",
             "Order Update · #" + order.getOrderNumber(),
             generatedOtp != null
                     ? "Your order is Out for Delivery! Share 4-digit OTP " + generatedOtp + " with your delivery partner on arrival."
                     : "Your order status is now " + newStatus.name().replace('_', ' ') + ".",
             "/user/orders/" + order.getOrderNumber()
     );
     notificationService.broadcastEventToRole(
             Role.ADMIN,
             "live_sync",
             java.util.Map.of("type", "ORDER_STATUS", "orderNumber", order.getOrderNumber())
     );
     if (order.getDeliveryBoy() != null) {
         notificationService.sendDirectEvent(
                 order.getDeliveryBoy().getEmail(),
                 "live_sync",
                 java.util.Map.of("type", "ORDER_STATUS", "orderNumber", order.getOrderNumber())
         );
     }
    }

    // 🔁 Mapper
    private AdminOrderResponse map(Order order) {

        List<OrderItem> items = orderItemRepository.findByOrder(order);
        Payment payment = paymentRepository.findByOrder(order).orElse(null);
        String phone = userPhoneRepository.findByUserAndIsPrimaryTrue(order.getUser())
                .map(UserPhone::getPhoneNumber)
                .orElseGet(() -> userPhoneRepository.findByUser(order.getUser()).stream()
                        .findFirst()
                        .map(UserPhone::getPhoneNumber)
                        .orElse(null));

        String riderPhone = null;
        if (order.getDeliveryBoy() != null) {
            riderPhone = userPhoneRepository.findByUserAndIsPrimaryTrue(order.getDeliveryBoy())
                    .map(UserPhone::getPhoneNumber)
                    .orElseGet(() -> userPhoneRepository.findByUser(order.getDeliveryBoy()).stream()
                            .findFirst()
                            .map(UserPhone::getPhoneNumber)
                            .orElse(null));
        }

        return AdminOrderResponse.builder()
                .orderNumber(order.getOrderNumber())
                .customerName(order.getUser().getFullName())
                .customerEmail(order.getUser().getEmail())
                .customerPhone(phone)
                .totalAmount(order.getTotalAmount())
                .deliveryCharge(order.getDeliveryCharge())
                .discount(order.getDiscount())
                .couponCode(order.getCoupon() != null ? order.getCoupon().getCode() : null)
                .finalAmount(order.getFinalAmount())
                .cancellationCharge(order.getCancellationCharge())
                .refundAmount(order.getRefundAmount())
                .orderStatus(order.getOrderStatus())
                .paymentStatus(payment != null ? payment.getPaymentStatus() : order.getPaymentStatus())
                .paymentMethod(order.getPaymentMethod() != null
                        ? order.getPaymentMethod()
                        : (payment != null ? payment.getPaymentMethod() : null))
                .transactionId(payment != null ? payment.getTransactionId() : null)
                .deliveryAddress(order.getDeliveryAddress())
                .returnReason(order.getReturnReason())
                .createdAt(order.getCreatedAt())
                .deliveredAt(order.getDeliveredAt())
                .pickupScheduledAt(order.getPickupScheduledAt())
                .qcCheckedAt(order.getQcCheckedAt())
                .qcNotes(order.getQcNotes())
                .qcCheckedBy(order.getQcCheckedBy())
                .deliveryBoyId(order.getDeliveryBoy() != null ? order.getDeliveryBoy().getId() : null)
                .deliveryBoyName(order.getDeliveryBoy() != null ? order.getDeliveryBoy().getFullName() : null)
                .deliveryBoyEmail(order.getDeliveryBoy() != null ? order.getDeliveryBoy().getEmail() : null)
                .deliveryBoyPhone(riderPhone)
                .assignedAt(order.getAssignedAt())
                .items(
                        items.stream()
                                .map(i -> OrderItemResponse.builder()
                                        .id(i.getId())
                                        .productName(i.getProductName())
                                        .unit(i.getUnit())
                                        .price(i.getPrice())
                                        .quantity(i.getQuantity())
                                        .totalPrice(i.getTotalPrice())
                                        .build()
                                ).toList()
                )
                .build();
    }
}
