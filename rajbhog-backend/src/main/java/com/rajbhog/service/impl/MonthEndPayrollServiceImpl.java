package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.response.MonthEndPayrollStatusResponse;
import com.rajbhog.dto.response.MonthEndPayrollStatusResponse.RiderPayrollPreview;
import com.rajbhog.entity.DeliveryPayout;
import com.rajbhog.entity.MonthlyPayrollBatch;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.User;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.Role;
import com.rajbhog.repository.DeliveryPayoutRepository;
import com.rajbhog.repository.MonthlyPayrollBatchRepository;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.AdminDeliveryBoyService;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.MonthEndPayrollService;
import com.rajbhog.service.NotificationService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class MonthEndPayrollServiceImpl implements MonthEndPayrollService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final String STATUS_PENDING = "PENDING_APPROVAL";
    private static final String STATUS_APPROVED = "APPROVED_WAITING_MONTH_END";
    private static final String STATUS_DISBURSED = "DISBURSED";

    private final MonthlyPayrollBatchRepository batchRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final DeliveryPayoutRepository deliveryPayoutRepository;
    private final AdminDeliveryBoyService adminDeliveryBoyService;
    private final EmailService emailService;
    private final NotificationService notificationService;

    @Override
    public MonthEndPayrollStatusResponse getCurrentMonthPayrollStatus() {
        LocalDate today = LocalDate.now(IST);
        YearMonth ym = YearMonth.from(today);
        String periodKey = ym.toString();
        String periodLabel = formatPeriodLabel(ym);
        LocalDate monthEndDate = ym.atEndOfMonth();
        long daysUntilMonthEnd = ChronoUnit.DAYS.between(today, monthEndDate);
        boolean inReminderWindow = daysUntilMonthEnd <= 2;

        List<RiderPayrollPreview> previews = buildRiderPreviews(ym, periodLabel);
        int pendingRiders = (int) previews.stream()
                .filter(r -> !r.isAlreadyPaidThisMonth() && r.getNetPayout().compareTo(BigDecimal.ZERO) > 0)
                .count();
        BigDecimal pendingTotal = previews.stream()
                .filter(r -> !r.isAlreadyPaidThisMonth() && r.getNetPayout().compareTo(BigDecimal.ZERO) > 0)
                .map(RiderPayrollPreview::getNetPayout)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        MonthlyPayrollBatch batch = batchRepository.findByPeriodKey(periodKey)
                .orElseGet(() -> MonthlyPayrollBatch.builder()
                        .periodKey(periodKey)
                        .periodLabel(periodLabel)
                        .status(STATUS_PENDING)
                        .riderCount(pendingRiders)
                        .totalAmount(pendingTotal)
                        .build());

        if (!STATUS_DISBURSED.equals(batch.getStatus())) {
            batch.setRiderCount(pendingRiders);
            batch.setTotalAmount(pendingTotal);
            if (batch.getId() != null) {
                batchRepository.save(batch);
            }
        }

        boolean requiresApproval = inReminderWindow
                && STATUS_PENDING.equals(batch.getStatus())
                && pendingRiders > 0;

        return MonthEndPayrollStatusResponse.builder()
                .periodKey(periodKey)
                .periodLabel(periodLabel)
                .status(batch.getStatus())
                .daysUntilMonthEnd(daysUntilMonthEnd)
                .monthEndDate(monthEndDate)
                .inReminderWindow(inReminderWindow)
                .requiresApproval(requiresApproval)
                .riderCount(batch.getRiderCount())
                .totalAmount(batch.getTotalAmount())
                .approvedBy(batch.getApprovedBy())
                .approvedAt(batch.getApprovedAt())
                .disbursedAt(batch.getDisbursedAt())
                .riders(previews)
                .build();
    }

    @Override
    public MonthEndPayrollStatusResponse approveCurrentMonthPayroll(String adminEmail) {
        LocalDate today = LocalDate.now(IST);
        YearMonth ym = YearMonth.from(today);
        String periodKey = ym.toString();
        String periodLabel = formatPeriodLabel(ym);
        LocalDate monthEndDate = ym.atEndOfMonth();
        long daysUntilMonthEnd = ChronoUnit.DAYS.between(today, monthEndDate);

        List<RiderPayrollPreview> previews = buildRiderPreviews(ym, periodLabel);
        int pendingRiders = (int) previews.stream()
                .filter(r -> !r.isAlreadyPaidThisMonth() && r.getNetPayout().compareTo(BigDecimal.ZERO) > 0)
                .count();
        BigDecimal pendingTotal = previews.stream()
                .filter(r -> !r.isAlreadyPaidThisMonth() && r.getNetPayout().compareTo(BigDecimal.ZERO) > 0)
                .map(RiderPayrollPreview::getNetPayout)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        MonthlyPayrollBatch batch = batchRepository.findByPeriodKey(periodKey)
                .orElseGet(() -> MonthlyPayrollBatch.builder()
                        .periodKey(periodKey)
                        .periodLabel(periodLabel)
                        .status(STATUS_PENDING)
                        .riderCount(pendingRiders)
                        .totalAmount(pendingTotal)
                        .build());

        if (!STATUS_DISBURSED.equals(batch.getStatus())) {
            batch.setStatus(STATUS_APPROVED);
            batch.setRiderCount(pendingRiders);
            batch.setTotalAmount(pendingTotal);
            batch.setApprovedBy(adminEmail != null && !adminEmail.isBlank() ? adminEmail : "Store Admin");
            batch.setApprovedAt(LocalDateTime.now(IST));
            batch = batchRepository.save(batch);
        }

        // If today IS month-end day, automatically disburse immediately upon approval!
        if (daysUntilMonthEnd <= 0 && STATUS_APPROVED.equals(batch.getStatus())) {
            disburseBatch(batch, ym, periodLabel, batch.getApprovedBy());
        } else {
            notificationService.broadcastEventToRole(
                    Role.ADMIN,
                    "PAYROLL_STATUS_UPDATED",
                    Map.of("periodKey", periodKey, "status", batch.getStatus())
            );
        }

        return getCurrentMonthPayrollStatus();
    }

    @Override
    public void processHourlyPayrollCheck() {
        LocalDate today = LocalDate.now(IST);
        YearMonth ym = YearMonth.from(today);
        String periodKey = ym.toString();
        String periodLabel = formatPeriodLabel(ym);
        LocalDate monthEndDate = ym.atEndOfMonth();
        long daysUntilMonthEnd = ChronoUnit.DAYS.between(today, monthEndDate);

        if (daysUntilMonthEnd > 2) {
            return;
        }

        MonthlyPayrollBatch batch = batchRepository.findByPeriodKey(periodKey)
                .orElseGet(() -> {
                    List<RiderPayrollPreview> previews = buildRiderPreviews(ym, periodLabel);
                    int count = (int) previews.stream()
                            .filter(r -> !r.isAlreadyPaidThisMonth() && r.getNetPayout().compareTo(BigDecimal.ZERO) > 0)
                            .count();
                    BigDecimal total = previews.stream()
                            .filter(r -> !r.isAlreadyPaidThisMonth() && r.getNetPayout().compareTo(BigDecimal.ZERO) > 0)
                            .map(RiderPayrollPreview::getNetPayout)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    return batchRepository.save(MonthlyPayrollBatch.builder()
                            .periodKey(periodKey)
                            .periodLabel(periodLabel)
                            .status(STATUS_PENDING)
                            .riderCount(count)
                            .totalAmount(total)
                            .build());
                });

        if (STATUS_PENDING.equals(batch.getStatus()) && batch.getRiderCount() > 0) {
            notificationService.broadcastEventToRole(
                    Role.ADMIN,
                    "PAYROLL_APPROVAL_REMINDER",
                    Map.of(
                            "periodKey", periodKey,
                            "periodLabel", periodLabel,
                            "daysUntilMonthEnd", daysUntilMonthEnd,
                            "riderCount", batch.getRiderCount(),
                            "totalAmount", batch.getTotalAmount()
                    )
            );
        } else if (daysUntilMonthEnd <= 0 && STATUS_APPROVED.equals(batch.getStatus())) {
            disburseBatch(batch, ym, periodLabel, batch.getApprovedBy());
        }
    }

    private void disburseBatch(MonthlyPayrollBatch batch, YearMonth ym, String periodLabel, String approvedBy) {
        List<User> riders = userRepository.findByRole(Role.DELIVERY_BOY).stream()
                .filter(u -> Boolean.TRUE.equals(u.getActive()))
                .toList();

        int paidCount = 0;
        BigDecimal paidTotal = BigDecimal.ZERO;

        for (User rider : riders) {
            if (deliveryPayoutRepository.existsByDeliveryBoyAndPeriodLabelAndPayoutType(
                    rider, periodLabel, "SALARY")) {
                continue;
            }

            BigDecimal netPayout = computeRiderMonthlyTotal(rider, ym);
            if (netPayout.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            String txRef = "AUTO-BANK-" + ym.toString().replace("-", "") + "-" + rider.getId();
            DeliveryPayout payout = deliveryPayoutRepository.save(
                    DeliveryPayout.builder()
                            .deliveryBoy(rider)
                            .amount(netPayout)
                            .payoutType("SALARY")
                            .paymentMethod("BANK_TRANSFER")
                            .periodLabel(periodLabel)
                            .transactionRef(txRef)
                            .notes("Month-end automatic bank transfer (Approved by " + approvedBy + ")")
                            .paidBy(approvedBy != null ? approvedBy : "Auto Payroll")
                            .build()
            );

            paidCount++;
            paidTotal = paidTotal.add(netPayout);

            notificationService.notifyUser(
                    rider.getEmail(),
                    Role.DELIVERY_BOY,
                    "PAYOUT_CREDITED",
                    "Month-End Salary Credited · ₹" + netPayout.toPlainString(),
                    "Your " + periodLabel + " salary has been transferred via Bank Transfer (" + txRef + ").",
                    "/delivery/earnings"
            );

            try {
                byte[] slipPdf = adminDeliveryBoyService.generateSalarySlip(payout.getId());
                String slipNo = "SLIP-" + String.format("%05d", payout.getId());
                String acct = rider.getBankAccountNumber() != null ? rider.getBankAccountNumber() : "N/A";
                String ifsc = rider.getBankIfsc() != null ? rider.getBankIfsc() : "";
                String destDetails = (rider.getBankName() != null ? rider.getBankName() + " · " : "")
                        + "A/C " + acct + (ifsc.isBlank() ? "" : " (" + ifsc + ")");
                emailService.sendSalaryPayoutEmail(
                        rider.getEmail(),
                        rider.getFullName(),
                        slipNo,
                        periodLabel,
                        "SALARY",
                        "BANK_TRANSFER",
                        txRef,
                        netPayout,
                        destDetails,
                        slipPdf
                );
            } catch (Exception ex) {
                ex.printStackTrace();
            }
        }

        batch.setStatus(STATUS_DISBURSED);
        batch.setRiderCount(paidCount);
        batch.setTotalAmount(paidTotal);
        batch.setDisbursedAt(LocalDateTime.now(IST));
        batchRepository.save(batch);

        notificationService.notifyAdmins(
                "PAYOUT_CREDITED",
                "Month-End Payroll Disbursed · " + periodLabel,
                paidCount + " rider salaries totaling ₹" + paidTotal.toPlainString() + " sent via Bank Transfer.",
                "/admin/delivery-boys/payouts"
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "PAYROLL_STATUS_UPDATED",
                Map.of("periodKey", ym.toString(), "status", STATUS_DISBURSED)
        );
        notificationService.broadcastEventToRole(
                Role.ADMIN,
                "live_sync",
                Map.of("type", "RIDER_UPDATED")
        );
    }

    private List<RiderPayrollPreview> buildRiderPreviews(YearMonth ym, String periodLabel) {
        List<User> riders = userRepository.findByRole(Role.DELIVERY_BOY).stream()
                .filter(u -> Boolean.TRUE.equals(u.getActive()))
                .toList();
        List<RiderPayrollPreview> list = new ArrayList<>();
        for (User rider : riders) {
            long deliveries = countDeliveredInMonth(rider, ym);
            BigDecimal base = rider.getMonthlySalary() != null ? rider.getMonthlySalary() : BigDecimal.ZERO;
            BigDecimal perDel = rider.getPerDeliveryIncentive() != null ? rider.getPerDeliveryIncentive() : BigDecimal.ZERO;
            BigDecimal incentive = perDel.multiply(BigDecimal.valueOf(deliveries));
            BigDecimal net = base.add(incentive);
            boolean alreadyPaid = deliveryPayoutRepository.existsByDeliveryBoyAndPeriodLabelAndPayoutType(
                    rider, periodLabel, "SALARY");
            boolean hasBank = rider.getBankAccountNumber() != null && !rider.getBankAccountNumber().isBlank()
                    && rider.getBankIfsc() != null && !rider.getBankIfsc().isBlank();

            list.add(RiderPayrollPreview.builder()
                    .riderId(rider.getId())
                    .riderCode("RB-RIDER-" + String.format("%03d", rider.getId()))
                    .fullName(rider.getFullName())
                    .email(rider.getEmail())
                    .bankName(rider.getBankName())
                    .bankAccountNumber(rider.getBankAccountNumber())
                    .bankIfsc(rider.getBankIfsc())
                    .hasBankDetails(hasBank)
                    .baseSalary(base)
                    .deliveriesThisMonth(deliveries)
                    .perDeliveryIncentive(perDel)
                    .incentiveTotal(incentive)
                    .netPayout(net)
                    .alreadyPaidThisMonth(alreadyPaid)
                    .build());
        }
        return list;
    }

    private BigDecimal computeRiderMonthlyTotal(User rider, YearMonth ym) {
        BigDecimal base = rider.getMonthlySalary() != null ? rider.getMonthlySalary() : BigDecimal.ZERO;
        BigDecimal perDel = rider.getPerDeliveryIncentive() != null ? rider.getPerDeliveryIncentive() : BigDecimal.ZERO;
        long deliveries = countDeliveredInMonth(rider, ym);
        return base.add(perDel.multiply(BigDecimal.valueOf(deliveries)));
    }

    private long countDeliveredInMonth(User rider, YearMonth ym) {
        List<Order> allOrders = orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider);
        return allOrders.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.DELIVERED
                        && o.getDeliveredAt() != null
                        && o.getDeliveredAt().getYear() == ym.getYear()
                        && o.getDeliveredAt().getMonthValue() == ym.getMonthValue())
                .count();
    }

    private String formatPeriodLabel(YearMonth ym) {
        return ym.format(DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH));
    }
}
