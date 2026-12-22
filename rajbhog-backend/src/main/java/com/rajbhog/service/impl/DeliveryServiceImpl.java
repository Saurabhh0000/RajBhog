package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.request.DeliveryQcRequest;
import com.rajbhog.dto.response.DeliveryDashboardResponse;
import com.rajbhog.dto.response.DeliveryOrderResponse;
import com.rajbhog.dto.response.OrderEmailDto;
import com.rajbhog.dto.response.OrderItemResponse;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.OrderItem;
import com.rajbhog.entity.Payment;
import com.rajbhog.entity.User;
import com.rajbhog.entity.UserPhone;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentMethod;
import com.rajbhog.enums.PaymentStatus;
import com.rajbhog.enums.Role;
import com.rajbhog.exception.ApiException;
import com.rajbhog.exception.OrderException;
import com.rajbhog.repository.OrderItemRepository;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.PaymentRepository;
import com.rajbhog.repository.UserPhoneRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.AdminOrderService;
import com.rajbhog.service.DeliveryService;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.NotificationService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class DeliveryServiceImpl implements DeliveryService {

    private final UserRepository userRepository;
    private final UserPhoneRepository userPhoneRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final PaymentRepository paymentRepository;
    private final AdminOrderService adminOrderService;
    private final EmailService emailService;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public DeliveryDashboardResponse getDashboard(String email) {
        User rider = getActiveRider(email);
        List<Order> assigned = orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider);
        LocalDate today = LocalDate.now();

        long toDeliver = 0;
        long outForDelivery = 0;
        long deliveredToday = 0;
        long totalDelivered = 0;
        long pendingPickups = 0;
        long pickedUpForQc = 0;
        long qcPassed = 0;
        long qcFailed = 0;
        BigDecimal codPending = BigDecimal.ZERO;
        BigDecimal codCollectedToday = BigDecimal.ZERO;

        for (Order o : assigned) {
            OrderStatus st = o.getOrderStatus();
            Payment payment = paymentRepository.findByOrder(o).orElse(null);
            PaymentMethod method = o.getPaymentMethod() != null
                    ? o.getPaymentMethod()
                    : (payment != null ? payment.getPaymentMethod() : null);
            PaymentStatus payStatus = payment != null ? payment.getPaymentStatus() : o.getPaymentStatus();
            BigDecimal amt = o.getFinalAmount() != null ? o.getFinalAmount() : BigDecimal.ZERO;

            if (st == OrderStatus.PLACED || st == OrderStatus.CONFIRMED || st == OrderStatus.PACKED) {
                toDeliver++;
                if (method == PaymentMethod.COD && payStatus == PaymentStatus.PENDING) {
                    codPending = codPending.add(amt);
                }
            } else if (st == OrderStatus.OUT_FOR_DELIVERY) {
                outForDelivery++;
                if (method == PaymentMethod.COD && payStatus == PaymentStatus.PENDING) {
                    codPending = codPending.add(amt);
                }
            } else if (st == OrderStatus.DELIVERED) {
                totalDelivered++;
                if (o.getDeliveredAt() != null && o.getDeliveredAt().toLocalDate().equals(today)) {
                    deliveredToday++;
                    if (method == PaymentMethod.COD && payStatus == PaymentStatus.PAID) {
                        codCollectedToday = codCollectedToday.add(amt);
                    }
                }
            } else if (st == OrderStatus.PICKUP_SCHEDULED || st == OrderStatus.RETURN_APPROVED) {
                pendingPickups++;
            } else if (st == OrderStatus.RETURN_PICKED_UP) {
                pickedUpForQc++;
            } else if (st == OrderStatus.QC_PASSED) {
                qcPassed++;
            } else if (st == OrderStatus.QC_FAILED) {
                qcFailed++;
            }
        }

        return DeliveryDashboardResponse.builder()
                .riderName(rider.getFullName())
                .riderEmail(rider.getEmail())
                .riderPhone(findPhone(rider))
                .totalAssigned(assigned.size())
                .toDeliver(toDeliver)
                .outForDelivery(outForDelivery)
                .deliveredToday(deliveredToday)
                .totalDelivered(totalDelivered)
                .pendingPickups(pendingPickups)
                .pickedUpForQc(pickedUpForQc)
                .qcPassed(qcPassed)
                .qcFailed(qcFailed)
                .codPendingAmount(codPending)
                .codCollectedToday(codCollectedToday)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<DeliveryOrderResponse> getAssignedOrders(String email) {
        User rider = getActiveRider(email);
        return orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider)
                .stream()
                .map(this::map)
                .toList();
    }

    @Override
    public DeliveryOrderResponse startDelivery(String email, String orderNumber) {
        User rider = getActiveRider(email);
        Order order = getOwnedOrder(rider, orderNumber);

        OrderStatus current = order.getOrderStatus();
        if (current != OrderStatus.CONFIRMED && current != OrderStatus.PACKED && current != OrderStatus.PLACED) {
            throw new OrderException("Order cannot be started for delivery from status " + current.name().replace('_', ' ') + ".");
        }

        order.setOrderStatus(OrderStatus.OUT_FOR_DELIVERY);
        orderRepository.save(order);

        notificationService.notifyUser(
                order.getUser().getEmail(),
                Role.CUSTOMER,
                "ORDER_STATUS",
                "Out for Delivery · #" + order.getOrderNumber(),
                "Your order is on the way with " + riderDisplayName(rider) + "!",
                "/user/orders/" + order.getOrderNumber()
        );
        notificationService.notifyAdmins(
                "ORDER_STATUS",
                "Out for Delivery · #" + order.getOrderNumber(),
                riderDisplayName(rider) + " started delivering order #" + order.getOrderNumber() + ".",
                "/admin/orders"
        );

        return map(order);
    }

    @Override
    public DeliveryOrderResponse markDelivered(String email, String orderNumber, boolean codCollected) {
        User rider = getActiveRider(email);
        Order order = getOwnedOrder(rider, orderNumber);

        if (order.getOrderStatus() != OrderStatus.OUT_FOR_DELIVERY) {
            throw new OrderException("Start delivery before marking the order as delivered.");
        }

        Payment payment = paymentRepository.findByOrder(order).orElse(null);
        PaymentMethod method = order.getPaymentMethod() != null
                ? order.getPaymentMethod()
                : (payment != null ? payment.getPaymentMethod() : null);
        PaymentStatus payStatus = payment != null ? payment.getPaymentStatus() : order.getPaymentStatus();

        if (method == PaymentMethod.COD && payStatus == PaymentStatus.PENDING) {
            if (!codCollected) {
                throw new OrderException("Please confirm Cash on Delivery payment collection before marking delivered.");
            }
            order.setPaymentStatus(PaymentStatus.PAID);
            if (payment != null) {
                payment.setPaymentStatus(PaymentStatus.PAID);
                paymentRepository.save(payment);
            }
        }

        order.setOrderStatus(OrderStatus.DELIVERED);
        order.setDeliveredAt(LocalDateTime.now());
        orderRepository.save(order);

        List<OrderItem> items = orderItemRepository.findByOrder(order);
        String txnId = payment != null && payment.getTransactionId() != null && !payment.getTransactionId().isBlank()
                ? payment.getTransactionId()
                : "N/A";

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

        try {
            emailService.sendOrderDeliveredEmail(dto);
        } catch (Exception ignored) {
            // Keep delivery completion atomic even if email gateway blips
        }

        notificationService.notifyUser(
                order.getUser().getEmail(),
                Role.CUSTOMER,
                "ORDER_STATUS",
                "Order Delivered · #" + order.getOrderNumber(),
                "Your order was delivered by " + riderDisplayName(rider) + ". Thank you for shopping with RAJBHOG!",
                "/user/orders/" + order.getOrderNumber()
        );
        notificationService.notifyAdmins(
                "ORDER_STATUS",
                "Order Delivered · #" + order.getOrderNumber(),
                riderDisplayName(rider) + " completed delivery for order #" + order.getOrderNumber()
                        + (method == PaymentMethod.COD && codCollected ? " (COD collected)." : "."),
                "/admin/orders"
        );

        return map(order);
    }

    @Override
    public DeliveryOrderResponse markReturnPickedUp(String email, String orderNumber) {
        User rider = getActiveRider(email);
        Order order = getOwnedOrder(rider, orderNumber);

        adminOrderService.updateReturnWorkflow(
                order.getOrderNumber(),
                OrderStatus.RETURN_PICKED_UP,
                "Picked up by " + riderDisplayName(rider)
        );

        notificationService.notifyAdmins(
                "RETURN_PICKED_UP",
                "Return Picked Up · #" + order.getOrderNumber(),
                riderDisplayName(rider) + " picked up return order #" + order.getOrderNumber() + ".",
                "/admin/orders"
        );

        Order updated = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found."));
        return map(updated);
    }

    @Override
    public DeliveryOrderResponse submitQualityCheck(String email, String orderNumber, DeliveryQcRequest request) {
        User rider = getActiveRider(email);
        Order order = getOwnedOrder(rider, orderNumber);

        OrderStatus outcome = request.isPassed() ? OrderStatus.QC_PASSED : OrderStatus.QC_FAILED;
        String notes = (request.getNotes() != null && !request.getNotes().isBlank())
                ? request.getNotes().trim() + " — Checked by " + riderDisplayName(rider)
                : (request.isPassed()
                        ? "Passed doorstep/store quality check by " + riderDisplayName(rider)
                        : "Failed quality inspection by " + riderDisplayName(rider));

        // Reuses AdminOrderServiceImpl's exact refund-to-wallet + Payment/Order sync logic!
        adminOrderService.updateReturnWorkflow(order.getOrderNumber(), outcome, notes);

        notificationService.notifyAdmins(
                outcome.name(),
                (request.isPassed() ? "QC Passed & Refunded · #" : "QC Failed · #") + order.getOrderNumber(),
                riderDisplayName(rider) + " marked return #" + order.getOrderNumber() + " as "
                        + (request.isPassed() ? "QC PASSED (wallet refunded)." : "QC FAILED (no refund)."),
                "/admin/orders"
        );

        Order updated = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found."));
        return map(updated);
    }

    private User getActiveRider(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException("Delivery partner account not found."));
        if (user.getRole() != Role.DELIVERY_BOY) {
            throw new ApiException("Access denied. Delivery partner role required.");
        }
        if (!user.isActiveAccount()) {
            throw new ApiException("Your delivery partner account has been deactivated. Contact admin.");
        }
        return user;
    }

    private Order getOwnedOrder(User rider, String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found."));
        if (order.getDeliveryBoy() == null || !order.getDeliveryBoy().getId().equals(rider.getId())) {
            throw new ApiException("This order is not assigned to you.");
        }
        return order;
    }

    private String findPhone(User user) {
        return userPhoneRepository.findByUserAndIsPrimaryTrue(user)
                .map(UserPhone::getPhoneNumber)
                .orElseGet(() -> userPhoneRepository.findByUser(user).stream()
                        .findFirst()
                        .map(UserPhone::getPhoneNumber)
                        .orElse(null));
    }

    private String riderDisplayName(User rider) {
        return rider.getFullName() != null && !rider.getFullName().isBlank()
                ? rider.getFullName()
                : rider.getEmail();
    }

    private DeliveryOrderResponse map(Order order) {
        List<OrderItem> items = orderItemRepository.findByOrder(order);
        Payment payment = paymentRepository.findByOrder(order).orElse(null);
        PaymentMethod method = order.getPaymentMethod() != null
                ? order.getPaymentMethod()
                : (payment != null ? payment.getPaymentMethod() : null);
        PaymentStatus payStatus = payment != null ? payment.getPaymentStatus() : order.getPaymentStatus();
        BigDecimal codToCollect = (method == PaymentMethod.COD && payStatus == PaymentStatus.PENDING)
                ? (order.getFinalAmount() != null ? order.getFinalAmount() : BigDecimal.ZERO)
                : BigDecimal.ZERO;

        return DeliveryOrderResponse.builder()
                .orderNumber(order.getOrderNumber())
                .customerName(order.getUser().getFullName())
                .customerPhone(findPhone(order.getUser()))
                .deliveryAddress(order.getDeliveryAddress())
                .orderStatus(order.getOrderStatus())
                .paymentMethod(method)
                .paymentStatus(payStatus)
                .finalAmount(order.getFinalAmount())
                .codAmountToCollect(codToCollect)
                .refundAmount(order.getRefundAmount())
                .returnReason(order.getReturnReason())
                .qcNotes(order.getQcNotes())
                .qcCheckedBy(order.getQcCheckedBy())
                .createdAt(order.getCreatedAt())
                .assignedAt(order.getAssignedAt())
                .deliveredAt(order.getDeliveredAt())
                .pickupScheduledAt(order.getPickupScheduledAt())
                .qcCheckedAt(order.getQcCheckedAt())
                .items(items.stream().map(i ->
                        OrderItemResponse.builder()
                                .id(i.getId())
                                .productName(i.getProductName())
                                .unit(i.getUnit())
                                .price(i.getPrice())
                                .quantity(i.getQuantity())
                                .totalPrice(i.getTotalPrice())
                                .build()
                ).toList())
                .build();
    }
}
