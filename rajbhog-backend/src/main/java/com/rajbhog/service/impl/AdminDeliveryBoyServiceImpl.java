package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.request.ApplySalaryHikeRequest;
import com.rajbhog.dto.request.CreateDeliveryBoyRequest;
import com.rajbhog.dto.request.MarkAttendanceRequest;
import com.rajbhog.dto.request.RecordDeliveryPayoutRequest;
import com.rajbhog.dto.request.UpdateDeliveryBoyRequest;
import com.rajbhog.dto.response.DeliveryAttendanceResponse;
import com.rajbhog.dto.response.DeliveryBoyResponse;
import com.rajbhog.dto.response.DeliveryPayoutResponse;
import com.rajbhog.entity.DeliveryAttendance;
import com.rajbhog.entity.DeliveryPayout;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.User;
import com.rajbhog.entity.UserPhone;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.Role;
import com.rajbhog.exception.ApiException;
import com.rajbhog.exception.OrderException;
import com.rajbhog.exception.ResourceNotFoundException;
import com.rajbhog.repository.DeliveryAttendanceRepository;
import com.rajbhog.repository.DeliveryPayoutRepository;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.UserPhoneRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.AdminDeliveryBoyService;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.SalarySlipService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminDeliveryBoyServiceImpl implements AdminDeliveryBoyService {

    private final UserRepository userRepository;
    private final UserPhoneRepository userPhoneRepository;
    private final OrderRepository orderRepository;
    private final DeliveryPayoutRepository deliveryPayoutRepository;
    private final DeliveryAttendanceRepository deliveryAttendanceRepository;
    private final NotificationService notificationService;
    private final SalarySlipService salarySlipService;
    private final EmailService emailService;

    private static final DateTimeFormatter PERIOD_FMT =
            DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH);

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
                        .onDuty(false)
                        .vehicleType(clean(request.getVehicleType()))
                        .vehicleNumber(cleanUpper(request.getVehicleNumber()))
                        .drivingLicenseNumber(cleanUpper(request.getDrivingLicenseNumber()))
                        .monthlySalary(nonNegative(request.getMonthlySalary()))
                        .perDeliveryIncentive(nonNegative(request.getPerDeliveryIncentive()))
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

        // Send heartwarming welcome email with banner image to new rider
        try {
            emailService.sendRiderWelcomeEmail(
                    rider.getEmail(),
                    rider.getFullName(),
                    rider.getVehicleType(),
                    rider.getVehicleNumber(),
                    rider.getMonthlySalary(),
                    rider.getPerDeliveryIncentive()
            );
        } catch (Exception ex) {
            ex.printStackTrace();
        }

        return map(rider);
    }

    @Override
    public DeliveryBoyResponse updateDeliveryBoy(Long id, UpdateDeliveryBoyRequest request) {
        User rider = findDeliveryBoy(id);
        rider.setFullName(request.getFullName().trim());
        if (request.getActive() != null) {
            rider.setActive(request.getActive());
            if (!request.getActive()) {
                rider.setOnDuty(false);
            }
        }
        if (request.getVehicleType() != null) {
            rider.setVehicleType(clean(request.getVehicleType()));
        }
        if (request.getVehicleNumber() != null) {
            rider.setVehicleNumber(cleanUpper(request.getVehicleNumber()));
        }
        if (request.getDrivingLicenseNumber() != null) {
            rider.setDrivingLicenseNumber(cleanUpper(request.getDrivingLicenseNumber()));
        }
        if (request.getMonthlySalary() != null) {
            rider.setMonthlySalary(nonNegative(request.getMonthlySalary()));
        }
        if (request.getPerDeliveryIncentive() != null) {
            rider.setPerDeliveryIncentive(nonNegative(request.getPerDeliveryIncentive()));
        }
        userRepository.save(rider);

        if (request.getPhone() != null) {
            upsertPrimaryPhone(rider, normalizePhone(request.getPhone()));
        }

        if (Boolean.FALSE.equals(request.getActive())) {
            notificationService.sendDirectEvent(
                    rider.getEmail(),
                    "account_deactivated",
                    java.util.Map.of("message", "Your delivery partner account has been deactivated. Please contact the store admin.")
            );
        }
        notificationService.broadcastEventToRole(Role.ADMIN, "live_sync", java.util.Map.of("type", "RIDER_UPDATED"));

        return map(rider);
    }

    @Override
    public DeliveryBoyResponse updateActiveStatus(Long id, boolean active) {
        User rider = findDeliveryBoy(id);
        rider.setActive(active);
        if (!active) {
            rider.setOnDuty(false);
        }
        userRepository.save(rider);

        if (!active) {
            notificationService.sendDirectEvent(
                    rider.getEmail(),
                    "account_deactivated",
                    java.util.Map.of("message", "Your delivery partner account has been deactivated. Please contact the store admin.")
            );
        }
        notificationService.broadcastEventToRole(Role.ADMIN, "live_sync", java.util.Map.of("type", "RIDER_UPDATED"));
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
        List<DeliveryPayout> payouts = deliveryPayoutRepository.findByDeliveryBoyOrderByPaidAtDesc(rider);
        if (!payouts.isEmpty()) {
            throw new ApiException(
                    "Cannot delete delivery partner with salary payout history. Deactivate the account instead."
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
        notificationService.sendDirectEvent(
                order.getUser().getEmail(),
                "live_sync",
                java.util.Map.of("type", "ORDER_STATUS", "orderNumber", order.getOrderNumber())
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "ORDER_ASSIGNED", "orderNumber", order.getOrderNumber())
        );
    }

    @Override
    public DeliveryPayoutResponse recordPayout(Long deliveryBoyId, RecordDeliveryPayoutRequest request) {
        User rider = findDeliveryBoy(deliveryBoyId);
        String adminEmail = SecurityContextHolder.getContext().getAuthentication() != null
                ? SecurityContextHolder.getContext().getAuthentication().getName()
                : "Store Admin";

        DeliveryPayout payout = deliveryPayoutRepository.save(
                DeliveryPayout.builder()
                        .deliveryBoy(rider)
                        .amount(request.getAmount())
                        .payoutType(request.getPayoutType().trim().toUpperCase())
                        .paymentMethod(request.getPaymentMethod().trim().toUpperCase())
                        .periodLabel(request.getPeriodLabel().trim())
                        .transactionRef(clean(request.getTransactionRef()))
                        .notes(clean(request.getNotes()))
                        .paidBy(adminEmail)
                        .build()
        );

        notificationService.notifyUser(
                rider.getEmail(),
                Role.DELIVERY_BOY,
                "PAYOUT_CREDITED",
                "Payout Recorded · ₹" + request.getAmount().toPlainString(),
                request.getPayoutType().toUpperCase() + " payout for " + request.getPeriodLabel()
                        + " via " + request.getPaymentMethod().replace('_', ' ') + " has been recorded.",
                "/delivery/earnings"
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "RIDER_UPDATED")
        );

        // Generate Salary Slip PDF & email the rider safely (never fail payout if email service fails)
        try {
            byte[] slipPdf = buildSlipPdfForPayout(payout);
            String slipNo = "SLIP-" + String.format("%05d", payout.getId());
            String destDetails;
            if ("UPI".equalsIgnoreCase(payout.getPaymentMethod())) {
                destDetails = rider.getUpiId() != null && !rider.getUpiId().isBlank()
                        ? "UPI: " + rider.getUpiId()
                        : "UPI (not saved on profile)";
            } else if ("BANK_TRANSFER".equalsIgnoreCase(payout.getPaymentMethod())) {
                String acct = rider.getBankAccountNumber() != null ? rider.getBankAccountNumber() : "N/A";
                String ifsc = rider.getBankIfsc() != null ? rider.getBankIfsc() : "";
                destDetails = (rider.getBankName() != null ? rider.getBankName() + " · " : "")
                        + "A/C " + acct + (ifsc.isBlank() ? "" : " (" + ifsc + ")");
            } else {
                destDetails = "Cash Paid In-Person";
            }
            emailService.sendSalaryPayoutEmail(
                    rider.getEmail(),
                    rider.getFullName(),
                    slipNo,
                    payout.getPeriodLabel(),
                    payout.getPayoutType(),
                    payout.getPaymentMethod(),
                    payout.getTransactionRef(),
                    payout.getAmount(),
                    destDetails,
                    slipPdf
            );
        } catch (Exception ex) {
            ex.printStackTrace();
        }

        return mapPayout(payout);
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] generateSalarySlip(Long payoutId) {
        DeliveryPayout payout = deliveryPayoutRepository.findById(payoutId)
                .orElseThrow(() -> new ResourceNotFoundException("Payout record not found."));
        return buildSlipPdfForPayout(payout);
    }

    private byte[] buildSlipPdfForPayout(DeliveryPayout payout) {
        User rider = payout.getDeliveryBoy();
        String phone = userPhoneRepository.findByUserAndIsPrimaryTrue(rider)
                .map(UserPhone::getPhoneNumber)
                .orElseGet(() -> userPhoneRepository.findByUser(rider).stream()
                        .findFirst()
                        .map(UserPhone::getPhoneNumber)
                        .orElse(null));
        LocalDate now = payout.getPaidAt() != null ? payout.getPaidAt().toLocalDate() : LocalDate.now();
        LocalDate monthStart = now.withDayOfMonth(1);
        LocalDate monthEnd = now.withDayOfMonth(now.lengthOfMonth());
        List<Order> allOrders = orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider);
        long deliveredThisMonth = allOrders.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.DELIVERED
                        && o.getDeliveredAt() != null
                        && o.getDeliveredAt().getYear() == now.getYear()
                        && o.getDeliveredAt().getMonthValue() == now.getMonthValue())
                .count();
        List<DeliveryAttendance> monthAttendance = deliveryAttendanceRepository
                .findByDeliveryBoyAndAttendanceDateBetweenOrderByAttendanceDateDesc(rider, monthStart, monthEnd);
        BigDecimal baseSalary = rider.getMonthlySalary() != null ? rider.getMonthlySalary() : BigDecimal.ZERO;
        com.rajbhog.util.RiderPerformanceHelper.PerformanceMetrics perf =
                com.rajbhog.util.RiderPerformanceHelper.calculate(allOrders, monthAttendance, baseSalary);

        return salarySlipService.generateSalarySlipPdf(
                payout,
                phone,
                perf.fullDaysThisMonth(),
                perf.halfDaysThisMonth(),
                perf.absentDaysThisMonth(),
                (int) Math.round(perf.attendancePercent()),
                deliveredThisMonth,
                perf.averageRating(),
                perf.ratingCount()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<DeliveryPayoutResponse> getPayoutsForRider(Long deliveryBoyId) {
        User rider = findDeliveryBoy(deliveryBoyId);
        return deliveryPayoutRepository.findByDeliveryBoyOrderByPaidAtDesc(rider)
                .stream()
                .map(this::mapPayout)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<DeliveryPayoutResponse> getAllPayouts() {
        return deliveryPayoutRepository.findAllByOrderByPaidAtDesc()
                .stream()
                .map(this::mapPayout)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<DeliveryAttendanceResponse> getAttendanceRecords(String month, Long deliveryBoyId) {
        List<DeliveryAttendance> rows;
        if (month != null && !month.isBlank()) {
            YearMonth ym = YearMonth.parse(month.trim());
            LocalDate start = ym.atDay(1);
            LocalDate end = ym.atEndOfMonth();
            if (deliveryBoyId != null) {
                User rider = findDeliveryBoy(deliveryBoyId);
                rows = deliveryAttendanceRepository
                        .findByDeliveryBoyAndAttendanceDateBetweenOrderByAttendanceDateDesc(rider, start, end);
            } else {
                rows = deliveryAttendanceRepository
                        .findByAttendanceDateBetweenOrderByAttendanceDateDesc(start, end);
            }
        } else if (deliveryBoyId != null) {
            User rider = findDeliveryBoy(deliveryBoyId);
            rows = deliveryAttendanceRepository.findByDeliveryBoyOrderByAttendanceDateDesc(rider);
        } else {
            rows = deliveryAttendanceRepository.findAllByOrderByAttendanceDateDesc();
        }
        return rows.stream().map(this::mapAttendance).toList();
    }

    @Override
    public DeliveryAttendanceResponse markAttendance(Long deliveryBoyId, MarkAttendanceRequest request) {
        User rider = findDeliveryBoy(deliveryBoyId);
        LocalDate date = (request.getDate() != null && !request.getDate().isBlank())
                ? LocalDate.parse(request.getDate().trim())
                : LocalDate.now();
        String status = (request.getStatus() != null && !request.getStatus().isBlank())
                ? request.getStatus().trim().toUpperCase()
                : "PRESENT";
        String adminEmail = SecurityContextHolder.getContext().getAuthentication() != null
                ? SecurityContextHolder.getContext().getAuthentication().getName()
                : "Admin";

        DeliveryAttendance record = deliveryAttendanceRepository
                .findByDeliveryBoyAndAttendanceDate(rider, date)
                .orElseGet(() -> DeliveryAttendance.builder()
                        .deliveryBoy(rider)
                        .attendanceDate(date)
                        .build());

        record.setStatus(status);
        record.setNotes(clean(request.getNotes()));
        record.setMarkedBy(adminEmail);
        if (("FULL_DAY".equals(status) || "PRESENT".equals(status))
                && record.getCheckInAt() == null
                && date.equals(LocalDate.now())) {
            record.setCheckInAt(LocalDateTime.now());
        }
        DeliveryAttendance saved = deliveryAttendanceRepository.save(record);

        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "ATTENDANCE_UPDATED")
        );
        notificationService.sendDirectEvent(
                rider.getEmail(),
                "live_sync",
                java.util.Map.of("type", "ATTENDANCE_UPDATED")
        );

        return mapAttendance(saved);
    }

    @Override
    public DeliveryBoyResponse applySalaryHike(Long deliveryBoyId, ApplySalaryHikeRequest request) {
        User rider = findDeliveryBoy(deliveryBoyId);
        BigDecimal current = rider.getMonthlySalary() != null ? rider.getMonthlySalary() : BigDecimal.ZERO;
        if (current.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException("Set a base monthly salary before applying a percentage hike.");
        }
        int pct = request.getPercent();
        BigDecimal nextSalary = current.multiply(BigDecimal.valueOf(100 + pct))
                .divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
        rider.setMonthlySalary(nextSalary);
        userRepository.save(rider);

        String note = request.getNotes() != null && !request.getNotes().isBlank()
                ? " (" + request.getNotes().trim() + ")"
                : "";
        notificationService.notifyUser(
                rider.getEmail(),
                Role.DELIVERY_BOY,
                "PAYOUT_CREDITED",
                "Salary Hike Awarded · +" + pct + "% 🎉",
                "Congratulations! Your monthly salary increased from ₹"
                        + current.toPlainString() + " to ₹" + nextSalary.toPlainString() + note,
                "/delivery/earnings"
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                java.util.Map.of("type", "RIDER_UPDATED")
        );
        return map(rider);
    }

    private DeliveryAttendanceResponse mapAttendance(DeliveryAttendance a) {
        User r = a.getDeliveryBoy();
        String phone = userPhoneRepository.findByUserAndIsPrimaryTrue(r)
                .map(UserPhone::getPhoneNumber)
                .orElseGet(() -> userPhoneRepository.findByUser(r).stream()
                        .findFirst()
                        .map(UserPhone::getPhoneNumber)
                        .orElse(null));
        Long mins = com.rajbhog.util.RiderPerformanceHelper.computeWorkedMinutes(a);
        return DeliveryAttendanceResponse.builder()
                .id(a.getId())
                .deliveryBoyId(r.getId())
                .deliveryBoyName(r.getFullName())
                .deliveryBoyEmail(r.getEmail())
                .deliveryBoyPhone(phone)
                .attendanceDate(a.getAttendanceDate())
                .checkInAt(a.getCheckInAt())
                .checkOutAt(a.getCheckOutAt())
                .workedMinutes(mins)
                .status(a.getStatus())
                .notes(a.getNotes())
                .markedBy(a.getMarkedBy())
                .build();
    }

    private User findDeliveryBoy(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery partner not found."));
        if (user.getRole() != Role.DELIVERY_BOY) {
            throw new ApiException("The specified user is not a delivery partner.");
        }
        return user;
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

    private BigDecimal nonNegative(BigDecimal val) {
        if (val == null || val.compareTo(BigDecimal.ZERO) < 0) return BigDecimal.ZERO;
        return val;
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
        if (phone == null) return;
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

    private DeliveryPayoutResponse mapPayout(DeliveryPayout p) {
        return DeliveryPayoutResponse.builder()
                .id(p.getId())
                .deliveryBoyId(p.getDeliveryBoy().getId())
                .deliveryBoyName(p.getDeliveryBoy().getFullName())
                .amount(p.getAmount())
                .payoutType(p.getPayoutType())
                .paymentMethod(p.getPaymentMethod())
                .periodLabel(p.getPeriodLabel())
                .transactionRef(p.getTransactionRef())
                .notes(p.getNotes())
                .paidBy(p.getPaidBy())
                .paidAt(p.getPaidAt())
                .build();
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

        LocalDate now = LocalDate.now();
        String currentPeriod = now.format(PERIOD_FMT);
        long deliveredThisMonth = orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider).stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.DELIVERED
                        && o.getDeliveredAt() != null
                        && o.getDeliveredAt().getYear() == now.getYear()
                        && o.getDeliveredAt().getMonthValue() == now.getMonthValue())
                .count();

        List<DeliveryPayout> payouts = deliveryPayoutRepository.findByDeliveryBoyOrderByPaidAtDesc(rider);
        BigDecimal totalPaidAllTime = payouts.stream()
                .map(p -> p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paidThisMonth = payouts.stream()
                .filter(p -> currentPeriod.equalsIgnoreCase(p.getPeriodLabel()))
                .map(p -> p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal baseSalary = rider.getMonthlySalary() != null ? rider.getMonthlySalary() : BigDecimal.ZERO;
        BigDecimal perDel = rider.getPerDeliveryIncentive() != null ? rider.getPerDeliveryIncentive() : BigDecimal.ZERO;
        BigDecimal earnedThisMonth = baseSalary.add(perDel.multiply(BigDecimal.valueOf(deliveredThisMonth)));
        BigDecimal monthlyDue = earnedThisMonth.subtract(paidThisMonth).max(BigDecimal.ZERO);

        List<Order> allRiderOrders = orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider);
        LocalDate monthStart = now.withDayOfMonth(1);
        LocalDate monthEnd = now.withDayOfMonth(now.lengthOfMonth());
        List<DeliveryAttendance> monthAttendance = deliveryAttendanceRepository
                .findByDeliveryBoyAndAttendanceDateBetweenOrderByAttendanceDateDesc(rider, monthStart, monthEnd);
        com.rajbhog.util.RiderPerformanceHelper.PerformanceMetrics perf =
                com.rajbhog.util.RiderPerformanceHelper.calculate(allRiderOrders, monthAttendance, baseSalary);

        return DeliveryBoyResponse.builder()
                .id(rider.getId())
                .fullName(rider.getFullName())
                .email(rider.getEmail())
                .phone(phone)
                .active(rider.isActiveAccount())
                .onDuty(rider.isOnDutyNow())
                .createdAt(rider.getCreatedAt())
                .vehicleType(rider.getVehicleType())
                .vehicleNumber(rider.getVehicleNumber())
                .drivingLicenseNumber(rider.getDrivingLicenseNumber())
                .emergencyContactName(rider.getEmergencyContactName())
                .emergencyContactPhone(rider.getEmergencyContactPhone())
                .monthlySalary(baseSalary)
                .perDeliveryIncentive(perDel)
                .totalPaidAllTime(totalPaidAllTime)
                .paidThisMonth(paidThisMonth)
                .deliveredThisMonth(deliveredThisMonth)
                .estimatedMonthlyDue(monthlyDue)
                .bankAccountHolder(rider.getBankAccountHolder())
                .bankName(rider.getBankName())
                .bankAccountNumber(rider.getBankAccountNumber())
                .bankIfsc(rider.getBankIfsc())
                .upiId(rider.getUpiId())
                .currentLatitude(rider.getCurrentLatitude())
                .currentLongitude(rider.getCurrentLongitude())
                .lastLocationAt(rider.getLastLocationAt())
                .activeDeliveries(activeDeliveries)
                .completedDeliveries(completedDeliveries)
                .pendingPickups(pendingPickups)
                .qcCompleted(qcCompleted)
                .averageRating(perf.averageRating())
                .ratingCount(perf.ratingCount())
                .fullDaysThisMonth(perf.fullDaysThisMonth())
                .halfDaysThisMonth(perf.halfDaysThisMonth())
                .absentDaysThisMonth(perf.absentDaysThisMonth())
                .attendancePercent(perf.attendancePercent())
                .recommendedHikePercent(perf.recommendedHikePercent())
                .recommendedNewSalary(perf.recommendedNewSalary())
                .hikeTierLabel(perf.hikeTierLabel())
                .build();
    }
}
