package com.rajbhog.service.impl;

import java.time.LocalDateTime;
import java.util.List;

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

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        if (order.getOrderStatus() != OrderStatus.RETURN_REQUESTED) {
            throw new OrderException("Invalid return flow");
        }

        if (status == OrderStatus.RETURN_APPROVED) {
            Payment payment = paymentRepository.findByOrder(order).orElse(null);

            if (order.getPaymentStatus() == PaymentStatus.REFUNDED
                    || (payment != null && payment.getPaymentStatus() == PaymentStatus.REFUNDED)) {
                throw new OrderException("This order has already been refunded.");
            }

            java.math.BigDecimal refundAmount = (order.getRefundAmount() != null
                    && order.getRefundAmount().compareTo(java.math.BigDecimal.ZERO) > 0)
                    ? order.getRefundAmount()
                    : order.getFinalAmount();

            if (order.getPaymentStatus() == PaymentStatus.PAID
                    || (payment != null && payment.getPaymentStatus() == PaymentStatus.PAID)) {
                if (refundAmount != null && refundAmount.compareTo(java.math.BigDecimal.ZERO) > 0) {
                    walletService.creditWallet(
                            order.getUser(),
                            refundAmount,
                            "RETURN_REFUND_" + order.getOrderNumber()
                    );
                }
                order.setPaymentStatus(PaymentStatus.REFUNDED);
                order.setRefundAmount(refundAmount);
                if (payment != null) {
                    payment.setPaymentStatus(PaymentStatus.REFUNDED);
                    paymentRepository.save(payment);
                }
            }

            order.setOrderStatus(OrderStatus.RETURN_APPROVED);
        } else if (status == OrderStatus.RETURN_REJECTED) {

            order.setOrderStatus(OrderStatus.RETURN_REJECTED);
        }

        orderRepository.save(order);

        String returnMsg = status == OrderStatus.RETURN_APPROVED
                ? "Your return was approved and the refund has been credited to your wallet."
                : "Your return request could not be approved. Contact support for details.";
        notificationService.notifyUser(
                order.getUser().getEmail(),
                Role.CUSTOMER,
                "ORDER_STATUS",
                (status == OrderStatus.RETURN_APPROVED ? "Return Approved" : "Return Rejected") + " · #" + order.getOrderNumber(),
                returnMsg,
                "/user/orders/" + order.getOrderNumber()
        );
    }

    @Override
    public void updateOrderStatus(String orderNumber, UpdateOrderStatusRequest request) {

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        OrderStatus newStatus = request.getOrderStatus();

        // Delegate return approval / rejection so wallet + payment stay in 100% sync
        if (order.getOrderStatus() == OrderStatus.RETURN_REQUESTED
                && (newStatus == OrderStatus.RETURN_APPROVED || newStatus == OrderStatus.RETURN_REJECTED)) {
            handleReturn(orderNumber, newStatus);
            return;
        }

        // Cannot change cancelled / already-delivered / already-resolved-return orders
        if (order.getOrderStatus() == OrderStatus.CANCELLED ||
            order.getOrderStatus() == OrderStatus.DELIVERED ||
            order.getOrderStatus() == OrderStatus.RETURN_APPROVED) {
            throw new OrderException(
                "Orders marked as " + order.getOrderStatus().name().replace('_', ' ') + " cannot be changed."
            );
        }
        
        if (request.getOrderStatus() == OrderStatus.DELIVERED) {
            order.setDeliveredAt(LocalDateTime.now()); // 🔥 REQUIRED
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
             "Your order status is now " + newStatus.name().replace('_', ' ') + ".",
             "/user/orders/" + order.getOrderNumber()
     );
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
