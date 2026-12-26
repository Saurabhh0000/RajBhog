package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.request.CampaignRequest;
import com.rajbhog.dto.response.RetentionRunSummaryResponse;
import com.rajbhog.entity.Coupon;
import com.rajbhog.entity.EmailCampaign;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.User;
import com.rajbhog.entity.UserPhone;
import com.rajbhog.entity.VisitorLead;
import com.rajbhog.enums.DiscountType;
import com.rajbhog.enums.Role;
import com.rajbhog.enums.UserType;
import com.rajbhog.repository.CouponRepository;
import com.rajbhog.repository.EmailCampaignRepository;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.UserPhoneRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.repository.VisitorLeadRepository;
import com.rajbhog.repository.WalletTransactionRepository;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.RetentionCampaignService;
import com.rajbhog.service.WalletService;
import com.rajbhog.service.WhatsAppService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class RetentionCampaignServiceImpl implements RetentionCampaignService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final BigDecimal WINBACK_CREDIT_AMOUNT = BigDecimal.valueOf(50);
    private static final int WINBACK_EXPIRY_DAYS = 7;

    private final EmailCampaignRepository campaignRepository;
    private final UserRepository userRepository;
    private final UserPhoneRepository userPhoneRepository;
    private final VisitorLeadRepository visitorLeadRepository;
    private final OrderRepository orderRepository;
    private final CouponRepository couponRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final WalletService walletService;
    private final EmailService emailService;
    private final WhatsAppService whatsAppService;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public List<EmailCampaign> getAllCampaigns() {
        return campaignRepository.findAllByOrderByCreatedAtDesc();
    }

    @Override
    public EmailCampaign createOrSendCampaign(CampaignRequest request, String adminEmail) {
        LocalDateTime now = LocalDateTime.now(IST);
        boolean sendNow = request.getScheduledFor() == null || !request.getScheduledFor().isAfter(now);

        EmailCampaign campaign = EmailCampaign.builder()
                .campaignType(request.getCampaignType().trim().toUpperCase())
                .title(request.getTitle().trim())
                .subject(request.getSubject().trim())
                .messageBody(request.getMessageBody().trim())
                .couponCode(clean(request.getCouponCode()))
                .discountLabel(clean(request.getDiscountLabel()))
                .sendWhatsApp(request.isSendWhatsApp())
                .scheduledFor(request.getScheduledFor())
                .status(sendNow ? "SENT" : "SCHEDULED")
                .createdBy(adminEmail)
                .recipientCount(0)
                .build();

        campaign = campaignRepository.save(campaign);

        if (sendNow) {
            int count = dispatchCampaign(campaign);
            campaign.setRecipientCount(count);
            campaign.setSentAt(now);
            campaign.setStatus("SENT");
            campaign = campaignRepository.save(campaign);
        }

        return campaign;
    }

    @Override
    public RetentionRunSummaryResponse runAutomatedRetentionCycle() {
        LocalDateTime now = LocalDateTime.now(IST);
        int scheduledSent = 0;
        int reengagementSent = 0;
        int winbackCredited = 0;

        // 1. Send any due scheduled campaigns (Festivals, New Year, Sales, Offers)
        scheduledSent = dispatchDueScheduledCampaigns();

        List<User> customers = userRepository.findByRole(Role.CUSTOMER).stream()
                .filter(u -> Boolean.TRUE.equals(u.getActive()) && u.isVerified())
                .toList();

        for (User customer : customers) {
            // 2. Inactive login escalating discount emails (7d -> 10%, 14d -> 15%, 30d -> 20%)
            LocalDateTime lastActive = customer.getLastLoginAt() != null
                    ? customer.getLastLoginAt()
                    : customer.getCreatedAt();
            boolean cooledDown = customer.getLastReengagementSentAt() == null
                    || customer.getLastReengagementSentAt().isBefore(now.minusDays(7));

            if (lastActive != null && cooledDown) {
                long daysSinceLogin = ChronoUnit.DAYS.between(lastActive, now);
                String code = null;
                int pct = 0;
                BigDecimal minOrder = BigDecimal.valueOf(299);
                String headline = null;

                if (daysSinceLogin >= 30) {
                    code = "VIPBACK20";
                    pct = 20;
                    minOrder = BigDecimal.valueOf(499);
                    headline = "We Miss You! Enjoy 20% OFF Your Next Order";
                } else if (daysSinceLogin >= 14) {
                    code = "COMEBACK15";
                    pct = 15;
                    minOrder = BigDecimal.valueOf(399);
                    headline = "Extra 15% OFF Waiting in Your RAJBHOG Cart";
                } else if (daysSinceLogin >= 7) {
                    code = "MISSYOU10";
                    pct = 10;
                    minOrder = BigDecimal.valueOf(299);
                    headline = "Special 10% OFF Welcome-Back Offer";
                }

                if (code != null) {
                    ensureRetentionCoupon(code, pct, minOrder);
                    String body = "It has been " + daysSinceLogin
                            + " days since your last visit to RAJBHOG. Come back and enjoy "
                            + pct + "% OFF on orders above ₹" + minOrder.toPlainString() + "!";
                    try {
                        emailService.sendPromotionalCampaignEmail(
                                customer.getEmail(),
                                customer.getFullName(),
                                "WINBACK OFFER",
                                headline + " · RAJBHOG",
                                headline,
                                body,
                                code,
                                pct + "% OFF · MIN ORDER ₹" + minOrder.toPlainString()
                        );
                        sendWhatsAppToUser(
                                customer,
                                "Namaste " + safeName(customer) + "! " + body + " Use code: " + code + " at RAJBHOG."
                        );
                        customer.setLastReengagementSentAt(now);
                        userRepository.save(customer);
                        reengagementSent++;
                    } catch (Exception ex) {
                        log.warn("Re-engagement email failed for {}: {}", customer.getEmail(), ex.getMessage());
                    }
                }
            }

            // 3. Inactive order expiring wallet credit (14+ days / 2+ weeks without order)
            List<Order> orders = orderRepository.findByUserOrderByCreatedAtDesc(customer);
            LocalDateTime lastOrderAt = orders.isEmpty() ? customer.getCreatedAt() : orders.get(0).getCreatedAt();
            if (lastOrderAt != null && ChronoUnit.DAYS.between(lastOrderAt, now) >= 14) {
                boolean recentlyCredited = walletTransactionRepository
                        .existsByUserAndReferenceStartingWithAndCreatedAtAfter(
                                customer,
                                "WINBACK_",
                                now.minusDays(30)
                        );
                if (!recentlyCredited) {
                    LocalDateTime expiryAt = now.plusDays(WINBACK_EXPIRY_DAYS);
                    String expiryLabel = expiryAt.format(DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH));
                    String ref = "WINBACK_" + now.format(DateTimeFormatter.ofPattern("yyyyMMdd"));
                    String desc = "Welcome-back bonus credit (valid " + WINBACK_EXPIRY_DAYS + " days, expires " + expiryLabel + ")";

                    walletService.creditWalletWithExpiry(
                            customer,
                            WINBACK_CREDIT_AMOUNT,
                            ref,
                            desc,
                            expiryAt
                    );

                    notificationService.notifyUser(
                            customer.getEmail(),
                            Role.CUSTOMER,
                            "WALLET_CREDIT",
                            "₹" + WINBACK_CREDIT_AMOUNT.toPlainString() + " Bonus Credited!",
                            "We missed you! ₹" + WINBACK_CREDIT_AMOUNT.toPlainString()
                                    + " has been added to your wallet (valid until " + expiryLabel + ").",
                            "/user/wallet"
                    );

                    try {
                        emailService.sendWinbackWalletCreditEmail(
                                customer.getEmail(),
                                customer.getFullName(),
                                WINBACK_CREDIT_AMOUNT,
                                WINBACK_EXPIRY_DAYS,
                                expiryLabel
                        );
                    } catch (Exception ex) {
                        log.warn("Winback wallet email failed for {}: {}", customer.getEmail(), ex.getMessage());
                    }

                    sendWhatsAppToUser(
                            customer,
                            "Namaste " + safeName(customer) + "! We credited ₹" + WINBACK_CREDIT_AMOUNT.toPlainString()
                                    + " bonus to your RAJBHOG Wallet. Use it before " + expiryLabel + " before it expires!"
                    );

                    winbackCredited++;
                }
            }
        }

        return RetentionRunSummaryResponse.builder()
                .reengagementEmailsSent(reengagementSent)
                .winbackWalletCreditsIssued(winbackCredited)
                .scheduledCampaignsSent(scheduledSent)
                .build();
    }

    @Override
    public int dispatchDueScheduledCampaigns() {
        LocalDateTime now = LocalDateTime.now(IST);
        List<EmailCampaign> dueCampaigns = campaignRepository
                .findByStatusAndScheduledForLessThanEqual("SCHEDULED", now);
        int scheduledSent = 0;
        for (EmailCampaign c : dueCampaigns) {
            int count = dispatchCampaign(c);
            c.setStatus("SENT");
            c.setSentAt(now);
            c.setRecipientCount(count);
            campaignRepository.save(c);
            scheduledSent++;
        }
        return scheduledSent;
    }

    private int dispatchCampaign(EmailCampaign campaign) {
        List<User> customers = userRepository.findByRole(Role.CUSTOMER).stream()
                .filter(u -> Boolean.TRUE.equals(u.getActive()) && u.isVerified())
                .toList();

        Set<String> emailedAddresses = new HashSet<>();
        int sent = 0;
        for (User customer : customers) {
            try {
                if (customer.getEmail() != null) {
                    emailedAddresses.add(customer.getEmail().trim().toLowerCase(Locale.ROOT));
                }
                emailService.sendPromotionalCampaignEmail(
                        customer.getEmail(),
                        customer.getFullName(),
                        campaign.getCampaignType(),
                        campaign.getSubject(),
                        campaign.getTitle(),
                        campaign.getMessageBody(),
                        campaign.getCouponCode(),
                        campaign.getDiscountLabel()
                );
                if (campaign.isSendWhatsApp()) {
                    String waMsg = "Namaste " + safeName(customer) + "! " + campaign.getTitle() + " — "
                            + campaign.getMessageBody()
                            + (campaign.getCouponCode() != null && !campaign.getCouponCode().isBlank()
                                    ? " Code: " + campaign.getCouponCode()
                                    : "");
                    sendWhatsAppToUser(customer, waMsg);
                }
                sent++;
            } catch (Exception ex) {
                log.warn("Campaign email failed for {}: {}", customer.getEmail(), ex.getMessage());
            }
        }

        // Also send to subscribed website visitors who haven't registered yet
        List<VisitorLead> visitorLeads = visitorLeadRepository.findBySubscribedTrueOrderByCreatedAtDesc();
        for (VisitorLead lead : visitorLeads) {
            String leadEmail = lead.getEmail() != null ? lead.getEmail().trim().toLowerCase(Locale.ROOT) : "";
            if (leadEmail.isEmpty() || !emailedAddresses.add(leadEmail)) {
                continue;
            }
            try {
                String leadName = (lead.getFullName() != null && !lead.getFullName().isBlank())
                        ? lead.getFullName()
                        : "Friend";
                emailService.sendPromotionalCampaignEmail(
                        lead.getEmail(),
                        leadName,
                        campaign.getCampaignType(),
                        campaign.getSubject(),
                        campaign.getTitle(),
                        campaign.getMessageBody(),
                        campaign.getCouponCode(),
                        campaign.getDiscountLabel()
                );
                if (campaign.isSendWhatsApp() && lead.getPhoneNumber() != null && !lead.getPhoneNumber().isBlank()) {
                    String waMsg = "Namaste " + leadName + "! " + campaign.getTitle() + " — "
                            + campaign.getMessageBody()
                            + (campaign.getCouponCode() != null && !campaign.getCouponCode().isBlank()
                                    ? " Code: " + campaign.getCouponCode()
                                    : "");
                    whatsAppService.sendWhatsAppMessage(lead.getPhoneNumber(), waMsg);
                }
                sent++;
            } catch (Exception ex) {
                log.warn("Campaign email failed for visitor lead {}: {}", lead.getEmail(), ex.getMessage());
            }
        }
        return sent;
    }

    private void ensureRetentionCoupon(String code, int pct, BigDecimal minOrder) {
        couponRepository.findByCodeIgnoreCase(code).ifPresentOrElse(
                existing -> {
                    existing.setActive(true);
                    if (existing.getExpiryAt() == null || existing.getExpiryAt().isBefore(LocalDateTime.now().plusDays(7))) {
                        existing.setExpiryAt(LocalDateTime.now().plusDays(14));
                    }
                    couponRepository.save(existing);
                },
                () -> couponRepository.save(
                        Coupon.builder()
                                .code(code)
                                .discountType(DiscountType.PERCENT)
                                .discountValue(BigDecimal.valueOf(pct))
                                .minOrderAmount(minOrder)
                                .maxUsage(5000)
                                .usedCount(0)
                                .perUserLimit(2)
                                .active(true)
                                .userType(UserType.ALL)
                                .showBanner(false)
                                .bannerText(pct + "% OFF Welcome-Back Offer")
                                .expiryAt(LocalDateTime.now().plusDays(14))
                                .build()
                )
        );
    }

    private void sendWhatsAppToUser(User user, String message) {
        userPhoneRepository.findByUserAndIsPrimaryTrue(user)
                .map(UserPhone::getPhoneNumber)
                .or(() -> userPhoneRepository.findByUser(user).stream().findFirst().map(UserPhone::getPhoneNumber))
                .ifPresent(phone -> whatsAppService.sendWhatsAppMessage(phone, message));
    }

    private String safeName(User u) {
        return (u.getFullName() != null && !u.getFullName().isBlank()) ? u.getFullName() : "Friend";
    }

    private String clean(String v) {
        return (v == null || v.isBlank()) ? null : v.trim().toUpperCase();
    }
}
