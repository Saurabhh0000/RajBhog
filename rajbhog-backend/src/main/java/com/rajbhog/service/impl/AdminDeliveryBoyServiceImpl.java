package com.rajbhog.service.impl;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.request.CreateDeliveryBoyRequest;
import com.rajbhog.dto.request.UpdateDeliveryBoyRequest;
import com.rajbhog.dto.response.DeliveryBoyResponse;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.User;
import com.rajbhog.entity.UserPhone;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.Role;
import com.rajbhog.exception.ApiException;
import com.rajbhog.exception.OrderException;
import com.rajbhog.exception.ResourceNotFoundException;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.UserPhoneRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.AdminDeliveryBoyService;
import com.rajbhog.service.NotificationService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminDeliveryBoyServiceImpl implements AdminDeliveryBoyService {

    private final UserRepository userRepository;
    private final UserPhoneRepository userPhoneRepository;
    private final OrderRepository orderRepository;
    private final NotificationService notificationService;

    private static final List<OrderStatus> ACTIVE_DELIVERY_STATUSES = List.of(
            OrderStatus.PLACED,
            OrderStatus.CONFIRMED,
            OrderStatus.PACKED,
            OrderStatus.OUT_FOR_DELIVERY
    );

    private static final List<OrderStatus> PENDING_PICKUP_STATUSES = List.of(
            OrderStatus.RETURN_APPROVED,
            OrderStatus.PICKUP_SCHEDULED,
            OrderStatus.RETURN_PICKED_UP
    );

    private static final List<OrderStatus> QC_DONE_STATUSES = List.of(
            OrderStatus.QC_PASSED,
            OrderStatus.QC_FAILED
    );

    @Override
    @Transactional(readOnly = true)
    public List<DeliveryBoyResponse> getAllDeliveryBoys() {
        return userRepository.findByRole(Role.DELIVERY_BOY)
                .stream()
                .map(this::map)
                .toList();
    }

    @Override
    public DeliveryBoyResponse createDeliveryBoy(CreateDeliveryBoyRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String name = request.getFullName().trim();
        String phone = normalizePhone(request.getPhone());

        if (userRepository.existsByEmail(email)) {
            throw new ApiException("An account with email '" + email + "' already exists.");
        }

        User rider = userRepository.save(
                User.builder()
                        .fullName(name)
                        .email(email)
                        .role(Role.DELIVERY_BOY)
                        .isVerified(true)
                        .active(true)
                        .build()
        );

        if (phone != null) {
            userPhoneRepository.save(
                    UserPhone.builder()
                            .user(rider)
                            .phoneNumber(phone)
                            .isPrimary(true)
                            .isVerified(true)
                            .build()
            );
        }

        notificationService.notifyUser(
                rider.getEmail(),
                Role.DELIVERY_BOY,
                "DELIVERY_WELCOME",
                "Welcome to RAJBHOG Delivery Team",
                "Your delivery partner account is ready. Sign in using OTP to view assigned deliveries and return pickups.",
                "/delivery/dashboard"
        );

        return map(rider);
    }

    @Override
    public DeliveryBoyResponse updateDeliveryBoy(Long id, UpdateDeliveryBoyRequest request) {
        User rider = findDeliveryBoy(id);
        rider.setFullName(request.getFullName().trim());
        if (request.getActive() != null) {
            rider.setActive(request.getActive());
        }
        userRepository.save(rider);

        if (request.getPhone() != null) {
            upsertPrimaryPhone(rider, normalizePhone(request.getPhone()));
        }

        return map(rider);
    }

    @Override
    public DeliveryBoyResponse updateActiveStatus(Long id, boolean active) {
        User rider = findDeliveryBoy(id);
        rider.setActive(active);
        userRepository.save(rider);
        return map(rider);
    }

    @Override
    public void deleteDeliveryBoy(Long id) {
        User rider = findDeliveryBoy(id);
        long assignedCount = orderRepository.countByDeliveryBoy(rider);
        if (assignedCount > 0) {
            throw new ApiException(
                    "Cannot delete delivery partner with " + assignedCount
                            + " assigned order(s). Deactivate the account instead to preserve order history."
            );
        }
        List<UserPhone> phones = userPhoneRepository.findByUser(rider);
        if (!phones.isEmpty()) {
            userPhoneRepository.deleteAll(phones);
        }
        userRepository.delete(rider);
    }

    @Override
    public void assignOrder(String orderNumber, Long deliveryBoyId) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found."));

        if (deliveryBoyId == null) {
            order.setDeliveryBoy(null);
            order.setAssignedAt(null);
            orderRepository.save(order);
            return;
        }

        User rider = findDeliveryBoy(deliveryBoyId);
        if (!rider.isActiveAccount()) {
            throw new ApiException("Selected delivery partner is currently inactive. Activate them before assigning orders.");
        }

        order.setDeliveryBoy(rider);
        order.setAssignedAt(LocalDateTime.now());
        if (order.getOrderStatus() == OrderStatus.RETURN_APPROVED) {
            order.setOrderStatus(OrderStatus.PICKUP_SCHEDULED);
            order.setPickupScheduledAt(LocalDateTime.now());
        }
        orderRepository.save(order);

        boolean isPickup = order.getOrderStatus() == OrderStatus.PICKUP_SCHEDULED
                || order.getOrderStatus() == OrderStatus.RETURN_PICKED_UP;

        notificationService.notifyUser(
                rider.getEmail(),
                Role.DELIVERY_BOY,
                isPickup ? "RETURN_ASSIGNED" : "DELIVERY_ASSIGNED",
                (isPickup ? "Return Pickup Assigned · #" : "New Delivery Assigned · #") + order.getOrderNumber(),
                isPickup
                        ? "Pickup & quality check assigned for order #" + order.getOrderNumber() + "."
                        : "You have been assigned order #" + order.getOrderNumber() + " for delivery.",
                isPickup ? "/delivery/pickups" : "/delivery/deliveries"
        );
    }

    private User findDeliveryBoy(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery partner not found."));
        if (user.getRole() != Role.DELIVERY_BOY) {
            throw new ApiException("The specified user is not a delivery partner.");
        }
        return user;
    }

    private String normalizePhone(String raw) {
        if (raw == null) return null;
        String cleaned = raw.trim().replaceAll("\\s+", "");
        if (cleaned.isEmpty()) return null;
        if (cleaned.length() > 15) {
            throw new ApiException("Phone number must be 15 characters or fewer.");
        }
        return cleaned;
    }

    private void upsertPrimaryPhone(User rider, String phone) {
        List<UserPhone> existing = userPhoneRepository.findByUser(rider);
        if (phone == null) {
            return;
        }
        for (UserPhone p : existing) {
            if (p.getPhoneNumber().equals(phone)) {
                userPhoneRepository.clearPrimaryForUser(rider);
                p.setPrimary(true);
                p.setVerified(true);
                userPhoneRepository.save(p);
                return;
            }
        }
        userPhoneRepository.clearPrimaryForUser(rider);
        userPhoneRepository.save(
                UserPhone.builder()
                        .user(rider)
                        .phoneNumber(phone)
                        .isPrimary(true)
                        .isVerified(true)
                        .build()
        );
    }

    private DeliveryBoyResponse map(User rider) {
        String phone = userPhoneRepository.findByUserAndIsPrimaryTrue(rider)
                .map(UserPhone::getPhoneNumber)
                .orElseGet(() -> userPhoneRepository.findByUser(rider).stream()
                        .findFirst()
                        .map(UserPhone::getPhoneNumber)
                        .orElse(null));

        long activeDeliveries = orderRepository.countByDeliveryBoyAndOrderStatusIn(rider, ACTIVE_DELIVERY_STATUSES);
        long completedDeliveries = orderRepository.countByDeliveryBoyAndOrderStatus(rider, OrderStatus.DELIVERED);
        long pendingPickups = orderRepository.countByDeliveryBoyAndOrderStatusIn(rider, PENDING_PICKUP_STATUSES);
        long qcCompleted = orderRepository.countByDeliveryBoyAndOrderStatusIn(rider, QC_DONE_STATUSES);

        return DeliveryBoyResponse.builder()
                .id(rider.getId())
                .fullName(rider.getFullName())
                .email(rider.getEmail())
                .phone(phone)
                .active(rider.isActiveAccount())
                .createdAt(rider.getCreatedAt())
                .activeDeliveries(activeDeliveries)
                .completedDeliveries(completedDeliveries)
                .pendingPickups(pendingPickups)
                .qcCompleted(qcCompleted)
                .build();
    }
}
