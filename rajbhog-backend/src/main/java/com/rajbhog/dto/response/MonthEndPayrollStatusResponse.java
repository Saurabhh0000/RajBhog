package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonthEndPayrollStatusResponse {
    private String periodKey;
    private String periodLabel;
    private String status; // PENDING_APPROVAL, APPROVED_WAITING_MONTH_END, DISBURSED
    private long daysUntilMonthEnd;
    private LocalDate monthEndDate;
    private boolean inReminderWindow;
    private boolean requiresApproval;
    private int riderCount;
    private BigDecimal totalAmount;
    private String approvedBy;
    private LocalDateTime approvedAt;
    private LocalDateTime disbursedAt;
    private List<RiderPayrollPreview> riders;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RiderPayrollPreview {
        private Long riderId;
        private String riderCode;
        private String fullName;
        private String email;
        private String bankName;
        private String bankAccountNumber;
        private String bankIfsc;
        private boolean hasBankDetails;
        private BigDecimal baseSalary;
        private long fullDays;
        private long halfDays;
        private long absentDays;
        private double attendancePercent;
        private BigDecimal attendanceDeduction;
        private double averageRating;
        private long ratingCount;
        private BigDecimal ratingBonus;
        private String ratingBonusLabel;
        private boolean annualHikeEligible;
        private int annualHikePercent;
        private BigDecimal annualHikeAmount;
        private BigDecimal effectiveBaseSalary;
        private long deliveriesThisMonth;
        private BigDecimal perDeliveryIncentive;
        private BigDecimal incentiveTotal;
        private BigDecimal netPayout;
        private boolean alreadyPaidThisMonth;
    }
}
