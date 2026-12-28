package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.request.DeliveryQcRequest;
import com.rajbhog.dto.request.UpdateRiderLocationRequest;
import com.rajbhog.dto.request.UpdateRiderSettingsRequest;
import com.rajbhog.dto.response.DeliveryAttendanceResponse;
import com.rajbhog.dto.response.DeliveryDashboardResponse;
import com.rajbhog.dto.response.DeliveryEarningsResponse;
import com.rajbhog.dto.response.DeliveryOrderResponse;
import com.rajbhog.dto.response.DeliveryPayoutResponse;
import com.rajbhog.dto.response.DeliverySettingsResponse;
import com.rajbhog.dto.response.OrderEmailDto;
import com.rajbhog.dto.response.OrderItemResponse;
import com.rajbhog.entity.DeliveryAttendance;
import com.rajbhog.entity.DeliveryPayout;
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
import com.rajbhog.exception.ResourceNotFoundException;
import com.rajbhog.repository.DeliveryAttendanceRepository;
import com.rajbhog.repository.DeliveryPayoutRepository;
import com.rajbhog.repository.OrderItemRepository;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.PaymentRepository;
import com.rajbhog.repository.UserPhoneRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.AdminOrderService;
import com.rajbhog.service.DeliveryService;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.SalarySlipService;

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
    private final DeliveryPayoutRepository deliveryPayoutRepository;
    private final DeliveryAttendanceRepository deliveryAttendanceRepository;
    private final AdminOrderService adminOrderService;
    private final EmailService emailService;
    private final NotificationService notificationService;
    private final SalarySlipService salarySlipService;

    private static final DateTimeFormatter PERIOD_FMT =
            DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH);

    @Override
    @Transactional(readOnly = true)
    public DeliveryDashboardResponse getDashboard(String email) {
        User rider = getActiveRider(email);
        List<Order> assigned = orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider);
        LocalDate today = LocalDate.now();
        String currentPeriod = today.format(PERIOD_FMT);

        long toDeliver = 0;
        long outForDelivery = 0;
        long deliveredToday = 0;
        long deliveredThisMonth = 0;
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
                if (o.getDeliveredAt() != null) {
                    if (o.getDeliveredAt().toLocalDate().equals(today)) {
                        deliveredToday++;
                        if (payStatus == PaymentStatus.PAID && method == PaymentMethod.COD) {
                            codCollectedToday = codCollectedToday.add(amt);
                        }
                    }
                    if (o.getDeliveredAt().getYear() == today.getYear()
                            && o.getDeliveredAt().getMonthValue() == today.getMonthValue()) {
                        deliveredThisMonth++;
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

        BigDecimal baseSalary = rider.getMonthlySalary() != null ? rider.getMonthlySalary() : BigDecimal.ZERO;
        BigDecimal perDel = rider.getPerDeliveryIncentive() != null ? rider.getPerDeliveryIncentive() : BigDecimal.ZERO;
        BigDecimal earningsThisMonth = baseSalary.add(perDel.multiply(BigDecimal.valueOf(deliveredThisMonth)));

        BigDecimal paidThisMonth = deliveryPayoutRepository.findByDeliveryBoyOrderByPaidAtDesc(rider).stream()
                .filter(p -> currentPeriod.equalsIgnoreCase(p.getPeriodLabel()))
                .map(p -> p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return DeliveryDashboardResponse.builder()
                .riderName(rider.getFullName())
                .riderEmail(rider.getEmail())
                .riderPhone(findPhone(rider))
                .onDuty(rider.isOnDutyNow())
                .vehicleType(rider.getVehicleType())
                .vehicleNumber(rider.getVehicleNumber())
                .currentLatitude(rider.getCurrentLatitude())
                .currentLongitude(rider.getCurrentLongitude())
                .lastLocationAt(rider.getLastLocationAt())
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
                .monthlySalary(baseSalary)
                .perDeliveryIncentive(perDel)
                .earningsThisMonth(earningsThisMonth)
                .paidThisMonth(paidThisMonth)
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

        String otp = com.rajbhog.util.RiderPerformanceHelper.generateDeliveryOtp();
        order.setOrderStatus(OrderStatus.OUT_FOR_DELIVERY);
        order.setDeliveryOtp(otp);
        order.setDeliveryOtpGeneratedAt(LocalDateTime.now());
        orderRepository.save(order);

        notificationService.notifyUser(
                order.getUser().getEmail(),
                Role.CUSTOMER,
                "ORDER_STATUS",
                "Out for Delivery · #" + order.getOrderNumber(),
                "Your order is on the way with " + riderDisplayName(rider)
                        + "! Share 4-digit OTP " + otp + " when your order arrives.",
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
    public DeliveryOrderResponse collectCodPayment(String email, String orderNumber, String mode, String reference) {
        User rider = getActiveRider(email);
        Order order = getOwnedOrder(rider, orderNumber);

        String cleanMode = (mode != null && !mode.isBlank()) ? mode.trim().toUpperCase() : "CASH";
        String cleanRef = (reference != null && !reference.isBlank()) ? reference.trim() : null;

        syncCodPayment(order, rider, cleanMode, cleanRef);
        return map(order);
    }

    @Override
    public DeliveryOrderResponse markDelivered(
            String email,
            String orderNumber,
            boolean codCollected,
            String paymentMode,
            String reference,
            String otp
    ) {
        User rider = getActiveRider(email);
        Order order = getOwnedOrder(rider, orderNumber);

        if (order.getOrderStatus() != OrderStatus.OUT_FOR_DELIVERY) {
            throw new OrderException("Start delivery before marking the order as delivered.");
        }

        // Strict 4-digit customer OTP verification before marking delivered
        if (order.getDeliveryOtp() != null && !order.getDeliveryOtp().isBlank()) {
            String supplied = otp == null ? "" : otp.trim();
            if (supplied.length() != 4 || !order.getDeliveryOtp().equals(supplied)) {
                throw new OrderException(
                        "Invalid 4-digit delivery OTP. Ask the customer for the OTP shown on their order page."
                );
            }
            order.setDeliveryOtpVerifiedAt(LocalDateTime.now());
            order.setDeliveryOtp(null);
        }

        Payment payment = paymentRepository.findByOrder(order).orElse(null);
        PaymentMethod method = order.getPaymentMethod() != null
                ? order.getPaymentMethod()
                : (payment != null ? payment.getPaymentMethod() : null);
        PaymentStatus payStatus = payment != null ? payment.getPaymentStatus() : order.getPaymentStatus();

        if (method == PaymentMethod.COD && payStatus == PaymentStatus.PENDING) {
            if (!codCollected) {
                throw new OrderException("Please collect and confirm payment (Cash or UPI) before marking this COD order delivered.");
            }
            String mode = (paymentMode != null && !paymentMode.isBlank()) ? paymentMode.trim().toUpperCase() : "CASH";
            String cleanRef = (reference != null && !reference.isBlank()) ? reference.trim() : null;
            syncCodPayment(order, rider, mode, cleanRef);
        }

        order.setOrderStatus(OrderStatus.DELIVERED);
        order.setDeliveredAt(LocalDateTime.now());
        orderRepository.save(order);

        List<OrderItem> items = orderItemRepository.findByOrder(order);
        Payment latestPayment = paymentRepository.findByOrder(order).orElse(null);
        String txnId = latestPayment != null && latestPayment.getTransactionId() != null && !latestPayment.getTransactionId().isBlank()
                ? latestPayment.getTransactionId()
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
                riderDisplayName(rider) + " completed delivery for order #" + order.getOrderNumber() + ".",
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

    @Override
    public DeliverySettingsResponse updateLocation(String email, UpdateRiderLocationRequest request) {
        User rider = getActiveRider(email);
        if (request.getLatitude() == null || request.getLongitude() == null) {
            throw new ApiException("Latitude and longitude are required.");
        }
        rider.setCurrentLatitude(request.getLatitude());
        rider.setCurrentLongitude(request.getLongitude());
        rider.setLastLocationAt(LocalDateTime.now());
        userRepository.save(rider);

        // Push live GPS sync silently to admins & customers with active orders for this rider
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "RIDER_LOCATION")
        );
        orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider).stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.OUT_FOR_DELIVERY
                        || o.getOrderStatus() == OrderStatus.PICKUP_SCHEDULED
                        || o.getOrderStatus() == OrderStatus.RETURN_PICKED_UP)
                .map(o -> o.getUser().getEmail())
                .distinct()
                .forEach(custEmail -> notificationService.sendDirectEvent(
                        custEmail,
                        "live_sync",
                        java.util.Map.of("type", "RIDER_LOCATION")
                ));

        return mapSettings(rider);
    }

    @Override
    public DeliverySettingsResponse updateDutyStatus(String email, boolean onDuty) {
        User rider = getActiveRider(email);
        rider.setOnDuty(onDuty);
        userRepository.save(rider);

        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "RIDER_UPDATED")
        );
        orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider).stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.OUT_FOR_DELIVERY
                        || o.getOrderStatus() == OrderStatus.PICKUP_SCHEDULED
                        || o.getOrderStatus() == OrderStatus.RETURN_PICKED_UP)
                .map(o -> o.getUser().getEmail())
                .distinct()
                .forEach(custEmail -> notificationService.sendDirectEvent(
                        custEmail,
                        "live_sync",
                        java.util.Map.of("type", "ORDER_STATUS")
                ));

        return mapSettings(rider);
    }

    @Override
    @Transactional(readOnly = true)
    public DeliverySettingsResponse getSettings(String email) {
        return mapSettings(getActiveRider(email));
    }

    @Override
    public DeliverySettingsResponse updateSettings(String email, UpdateRiderSettingsRequest request) {
        User rider = getActiveRider(email);
        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            rider.setFullName(request.getFullName().trim());
        }
        rider.setVehicleType(clean(request.getVehicleType()));
        rider.setVehicleNumber(cleanUpper(request.getVehicleNumber()));
        rider.setDrivingLicenseNumber(cleanUpper(request.getDrivingLicenseNumber()));
        rider.setEmergencyContactName(clean(request.getEmergencyContactName()));
        rider.setEmergencyContactPhone(clean(request.getEmergencyContactPhone()));
        rider.setBankAccountHolder(clean(request.getBankAccountHolder()));
        rider.setBankName(clean(request.getBankName()));
        rider.setBankAccountNumber(clean(request.getBankAccountNumber()));
        rider.setBankIfsc(cleanUpper(request.getBankIfsc()));
        rider.setUpiId(clean(request.getUpiId()));
        userRepository.save(rider);

        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            upsertPrimaryPhone(rider, request.getPhone().trim().replaceAll("\\s+", ""));
        }

        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "RIDER_UPDATED")
        );

        return mapSettings(rider);
    }

    @Override
    @Transactional(readOnly = true)
    public DeliveryEarningsResponse getEarnings(String email) {
        User rider = getActiveRider(email);
        LocalDate now = LocalDate.now();
        String currentPeriod = now.format(PERIOD_FMT);

        List<Order> assigned = orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider);
        long totalDelivered = 0;
        long deliveredThisMonth = 0;
        for (Order o : assigned) {
            if (o.getOrderStatus() == OrderStatus.DELIVERED) {
                totalDelivered++;
                if (o.getDeliveredAt() != null
                        && o.getDeliveredAt().getYear() == now.getYear()
                        && o.getDeliveredAt().getMonthValue() == now.getMonthValue()) {
                    deliveredThisMonth++;
                }
            }
        }

        BigDecimal baseSalary = rider.getMonthlySalary() != null ? rider.getMonthlySalary() : BigDecimal.ZERO;
        BigDecimal perDel = rider.getPerDeliveryIncentive() != null ? rider.getPerDeliveryIncentive() : BigDecimal.ZERO;
        BigDecimal incentiveThisMonth = perDel.multiply(BigDecimal.valueOf(deliveredThisMonth));
        BigDecimal totalEarned = baseSalary.add(incentiveThisMonth);

        List<DeliveryPayout> payouts = deliveryPayoutRepository.findByDeliveryBoyOrderByPaidAtDesc(rider);
        BigDecimal paidThisMonth = payouts.stream()
                .filter(p -> currentPeriod.equalsIgnoreCase(p.getPeriodLabel()))
                .map(p -> p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPaidAllTime = payouts.stream()
                .map(p -> p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pending = totalEarned.subtract(paidThisMonth).max(BigDecimal.ZERO);

        List<DeliveryPayoutResponse> payoutDtos = payouts.stream()
                .map(p -> DeliveryPayoutResponse.builder()
                        .id(p.getId())
                        .deliveryBoyId(rider.getId())
                        .deliveryBoyName(rider.getFullName())
                        .amount(p.getAmount())
                        .payoutType(p.getPayoutType())
                        .paymentMethod(p.getPaymentMethod())
                        .periodLabel(p.getPeriodLabel())
                        .transactionRef(p.getTransactionRef())
                        .notes(p.getNotes())
                        .paidBy(p.getPaidBy())
                        .paidAt(p.getPaidAt())
                        .build())
                .toList();

        LocalDate monthStart = now.withDayOfMonth(1);
        LocalDate monthEnd = now.withDayOfMonth(now.lengthOfMonth());
        List<DeliveryAttendance> monthAttendance = deliveryAttendanceRepository
                .findByDeliveryBoyAndAttendanceDateBetweenOrderByAttendanceDateDesc(rider, monthStart, monthEnd);
        com.rajbhog.util.RiderPerformanceHelper.PerformanceMetrics perf =
                com.rajbhog.util.RiderPerformanceHelper.calculate(assigned, monthAttendance, baseSalary);

        return DeliveryEarningsResponse.builder()
                .monthlySalary(baseSalary)
                .perDeliveryIncentive(perDel)
                .currentPeriod(currentPeriod)
                .deliveredThisMonth(deliveredThisMonth)
                .totalDelivered(totalDelivered)
                .estimatedIncentiveThisMonth(incentiveThisMonth)
                .totalEarningsThisMonth(totalEarned)
                .paidThisMonth(paidThisMonth)
                .pendingThisMonth(pending)
                .totalPaidAllTime(totalPaidAllTime)
                .bankAccountHolder(rider.getBankAccountHolder())
                .bankName(rider.getBankName())
                .bankAccountNumber(rider.getBankAccountNumber())
                .bankIfsc(rider.getBankIfsc())
                .upiId(rider.getUpiId())
                .averageRating(perf.averageRating())
                .ratingCount(perf.ratingCount())
                .fullDaysThisMonth(perf.fullDaysThisMonth())
                .halfDaysThisMonth(perf.halfDaysThisMonth())
                .absentDaysThisMonth(perf.absentDaysThisMonth())
                .attendancePercent(perf.attendancePercent())
                .recommendedHikePercent(perf.recommendedHikePercent())
                .hikeTierLabel(perf.hikeTierLabel())
                .payouts(payoutDtos)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<DeliveryAttendanceResponse> getMyAttendance(String email) {
        User rider = getActiveRider(email);
        return deliveryAttendanceRepository.findByDeliveryBoyOrderByAttendanceDateDesc(rider)
                .stream()
                .map(this::mapAttendance)
                .toList();
    }

    @Override
    public DeliveryAttendanceResponse checkIn(String email) {
        User rider = getActiveRider(email);
        LocalDate today = LocalDate.now(java.time.ZoneId.of("Asia/Kolkata"));
        DeliveryAttendance record = deliveryAttendanceRepository
                .findByDeliveryBoyAndAttendanceDate(rider, today)
                .orElseGet(() -> DeliveryAttendance.builder()
                        .deliveryBoy(rider)
                        .attendanceDate(today)
                        .build());

        if (record.getCheckInAt() == null) {
            record.setCheckInAt(LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata")));
        }
        record.setCheckOutAt(null);
        record.setStatus("FULL_DAY");
        record.setMarkedBy(riderDisplayName(rider));
        if ("SYSTEM_AUTO".equals(record.getMarkedBy()) || (record.getNotes() != null && record.getNotes().startsWith("Auto-marked ABSENT"))) {
            record.setNotes("Checked in by rider");
        }
        DeliveryAttendance saved = deliveryAttendanceRepository.save(record);

        rider.setOnDuty(true);
        userRepository.save(rider);

        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "ATTENDANCE_UPDATED")
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "RIDER_UPDATED")
        );

        return mapAttendance(saved);
    }

    @Override
    public DeliveryAttendanceResponse checkOut(String email) {
        User rider = getActiveRider(email);
        LocalDate today = LocalDate.now(java.time.ZoneId.of("Asia/Kolkata"));
        DeliveryAttendance record = deliveryAttendanceRepository
                .findByDeliveryBoyAndAttendanceDate(rider, today)
                .orElseThrow(() -> new ApiException("Please check in first before checking out."));

        record.setCheckOutAt(LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata")));
        if (record.getCheckInAt() != null) {
            long mins = Duration.between(record.getCheckInAt(), record.getCheckOutAt()).toMinutes();
            // Strict 8-hour shift classification: >=7.5h FULL_DAY, 4h-7.5h HALF_DAY, <4h ABSENT
            record.setStatus(com.rajbhog.util.RiderPerformanceHelper.classifyShiftByMinutes(mins));
        }
        DeliveryAttendance saved = deliveryAttendanceRepository.save(record);

        rider.setOnDuty(false);
        userRepository.save(rider);

        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "ATTENDANCE_UPDATED")
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "RIDER_UPDATED")
        );

        return mapAttendance(saved);
    }

    private DeliveryAttendanceResponse mapAttendance(DeliveryAttendance a) {
        User r = a.getDeliveryBoy();
        Long mins = com.rajbhog.util.RiderPerformanceHelper.computeWorkedMinutes(a);
        return DeliveryAttendanceResponse.builder()
                .id(a.getId())
                .deliveryBoyId(r.getId())
                .deliveryBoyName(r.getFullName())
                .deliveryBoyEmail(r.getEmail())
                .deliveryBoyPhone(findPhone(r))
                .attendanceDate(a.getAttendanceDate())
                .checkInAt(a.getCheckInAt())
                .checkOutAt(a.getCheckOutAt())
                .workedMinutes(mins)
                .status(a.getStatus())
                .notes(a.getNotes())
                .markedBy(a.getMarkedBy())
                .build();
    }

    private void syncCodPayment(Order order, User rider, String mode, String reference) {
        Payment payment = paymentRepository.findByOrder(order).orElse(null);
        PaymentStatus currentPayStatus = payment != null ? payment.getPaymentStatus() : order.getPaymentStatus();
        if (currentPayStatus == PaymentStatus.PAID) {
            return; // already synced
        }
        if (order.getOrderStatus() == OrderStatus.CANCELLED) {
            throw new OrderException("Cannot collect payment for a cancelled order.");
        }

        String txnId = reference != null
                ? reference
                : ("COD-" + mode + "-" + order.getOrderNumber());

        PaymentMethod methodToSave = "UPI".equalsIgnoreCase(mode) ? PaymentMethod.UPI : PaymentMethod.COD;

        order.setPaymentStatus(PaymentStatus.PAID);
        order.setPaymentMethod(methodToSave);
        orderRepository.save(order);

        if (payment != null) {
            payment.setPaymentStatus(PaymentStatus.PAID);
            payment.setPaymentMethod(methodToSave);
            payment.setTransactionId(txnId);
            paymentRepository.save(payment);
        } else {
            paymentRepository.save(
                    Payment.builder()
                            .order(order)
                            .amount(order.getFinalAmount() != null ? order.getFinalAmount() : BigDecimal.ZERO)
                            .paymentMethod(methodToSave)
                            .paymentStatus(PaymentStatus.PAID)
                            .transactionId(txnId)
                            .build()
            );
        }

        notificationService.notifyUser(
                order.getUser().getEmail(),
                Role.CUSTOMER,
                "PAYMENT_UPDATED",
                "Payment Received · #" + order.getOrderNumber(),
                "₹" + (order.getFinalAmount() != null ? order.getFinalAmount().toPlainString() : "0")
                        + " received via " + mode + " by " + riderDisplayName(rider) + ".",
                "/user/orders/" + order.getOrderNumber()
        );
        notificationService.notifyAdmins(
                "PAYMENT_UPDATED",
                "COD Collected (" + mode + ") · #" + order.getOrderNumber(),
                riderDisplayName(rider) + " collected ₹"
                        + (order.getFinalAmount() != null ? order.getFinalAmount().toPlainString() : "0")
                        + " via " + mode + " (Ref: " + txnId + ").",
                "/admin/payments"
        );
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

    private void upsertPrimaryPhone(User rider, String phone) {
        if (phone.length() > 15) {
            throw new ApiException("Phone number must be 15 characters or fewer.");
        }
        List<UserPhone> existing = userPhoneRepository.findByUser(rider);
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

    private String clean(String v) {
        if (v == null) return null;
        String t = v.trim();
        return t.isEmpty() ? null : t;
    }

    private String cleanUpper(String v) {
        String t = clean(v);
        return t == null ? null : t.toUpperCase();
    }

    private String riderDisplayName(User rider) {
        return rider.getFullName() != null && !rider.getFullName().isBlank()
                ? rider.getFullName()
                : rider.getEmail();
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] generateMySalarySlip(String email, Long payoutId) {
        User rider = getActiveRider(email);
        com.rajbhog.entity.DeliveryPayout payout = deliveryPayoutRepository.findById(payoutId)
                .orElseThrow(() -> new ResourceNotFoundException("Salary slip not found."));
        if (!payout.getDeliveryBoy().getId().equals(rider.getId())) {
            throw new ApiException("You do not have access to this salary slip.");
        }
        LocalDate refDate = payout.getPaidAt() != null ? payout.getPaidAt().toLocalDate() : LocalDate.now();
        LocalDate monthStart = refDate.withDayOfMonth(1);
        LocalDate monthEnd = refDate.withDayOfMonth(refDate.lengthOfMonth());
        List<Order> allOrders = orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider);
        long deliveredThisMonth = allOrders.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.DELIVERED
                        && o.getDeliveredAt() != null
                        && o.getDeliveredAt().getYear() == refDate.getYear()
                        && o.getDeliveredAt().getMonthValue() == refDate.getMonthValue())
                .count();
        List<DeliveryAttendance> monthAttendance = deliveryAttendanceRepository
                .findByDeliveryBoyAndAttendanceDateBetweenOrderByAttendanceDateDesc(rider, monthStart, monthEnd);
        BigDecimal baseSalary = rider.getMonthlySalary() != null ? rider.getMonthlySalary() : BigDecimal.ZERO;
        com.rajbhog.util.RiderPerformanceHelper.PerformanceMetrics perf =
                com.rajbhog.util.RiderPerformanceHelper.calculate(allOrders, monthAttendance, baseSalary);

        return salarySlipService.generateSalarySlipPdf(
                payout,
                findPhone(rider),
                perf.fullDaysThisMonth(),
                perf.halfDaysThisMonth(),
                perf.absentDaysThisMonth(),
                (int) Math.round(perf.attendancePercent()),
                deliveredThisMonth,
                perf.averageRating(),
                perf.ratingCount()
        );
    }

    private DeliverySettingsResponse mapSettings(User rider) {
        return DeliverySettingsResponse.builder()
                .id(rider.getId())
                .fullName(rider.getFullName())
                .email(rider.getEmail())
                .phone(findPhone(rider))
                .active(rider.isActiveAccount())
                .onDuty(rider.isOnDutyNow())
                .vehicleType(rider.getVehicleType())
                .vehicleNumber(rider.getVehicleNumber())
                .drivingLicenseNumber(rider.getDrivingLicenseNumber())
                .emergencyContactName(rider.getEmergencyContactName())
                .emergencyContactPhone(rider.getEmergencyContactPhone())
                .bankAccountHolder(rider.getBankAccountHolder())
                .bankName(rider.getBankName())
                .bankAccountNumber(rider.getBankAccountNumber())
                .bankIfsc(rider.getBankIfsc())
                .upiId(rider.getUpiId())
                .currentLatitude(rider.getCurrentLatitude())
                .currentLongitude(rider.getCurrentLongitude())
                .lastLocationAt(rider.getLastLocationAt())
                .build();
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
                .deliveryOtpRequired(order.getDeliveryOtp() != null && !order.getDeliveryOtp().isBlank())
                .deliveryRating(order.getDeliveryRating())
                .deliveryRatingComment(order.getDeliveryRatingComment())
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
