package com.rajbhog.service.impl;

import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Year;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import com.rajbhog.dto.response.OrderEmailDto;
import com.rajbhog.enums.PaymentMethod;
import com.rajbhog.exception.EmailSendException;
import com.rajbhog.service.BrevoEmailService;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.InvoiceService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

    private static final Map<String, String> TEMPLATE_CACHE = new ConcurrentHashMap<>();

    private final InvoiceService invoiceService;
    private final BrevoEmailService brevoEmailService;

    @Value("${app.frontend-url:https://rajbhog-store.netlify.app}")
    private String frontendUrl;

    // ---------- OTP EMAIL ----------
    @Override
    @Async("emailExecutor")
    public void sendOtpEmail(String toEmail, String otp) {
        try {
            String cleanUrl = (frontendUrl != null && frontendUrl.endsWith("/"))
                    ? frontendUrl.substring(0, frontendUrl.length() - 1)
                    : (frontendUrl != null ? frontendUrl : "https://rajbhog-store.netlify.app");
            String html = loadTemplate("email/otp-email.html")
                    .replace("{{FRONTEND_URL}}", cleanUrl)
                    .replace("{{OTP}}", otp)
                    .replace("{{YEAR}}", String.valueOf(Year.now().getValue()));

            sendHtmlEmail(toEmail, "Rajbhog OTP Verification", html);
        } catch (Exception ex) {
            ex.printStackTrace();
        }
    }

    // ---------- WELCOME EMAIL ----------
    @Override
    @Async("emailExecutor")
    public void sendWelcomeEmail(String toEmail) {
        try {
            String cleanUrl = (frontendUrl != null && frontendUrl.endsWith("/"))
                    ? frontendUrl.substring(0, frontendUrl.length() - 1)
                    : (frontendUrl != null ? frontendUrl : "https://rajbhog-store.netlify.app");

            String html = loadTemplate("email/welcome-email.html")
                    .replace("{{FRONTEND_URL}}", cleanUrl)
                    .replace("{{USER_EMAIL}}", escapeHtml(toEmail != null ? toEmail : "Guest"))
                    .replace("{{YEAR}}", String.valueOf(Year.now().getValue()));

            sendHtmlEmail(toEmail, "Welcome to the RAJBHOG Family! ✨", html);
        } catch (Exception ex) {
            System.err.println("WELCOME EMAIL FAILED for " + toEmail + ": " + ex.getMessage());
            ex.printStackTrace();
        }
    }

    // ---------- TICKET UPDATE EMAIL ----------
    @Override
    @Async("emailExecutor")
    public void sendTicketUpdateEmail(
            String to,
            String name,
            String subject,
            String ticketSubject,
            String resolutionMessage,
            String status) {
        try {
            String statusColor = "RESOLVED".equals(status) ? "#15803d" : "#be123c";

            String htmlContent = """
                    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#fcf8f2;border:1px solid #eadfce;border-radius:16px;color:#1e0d12;">
                        <h2 style="margin:0 0 12px;color:#4c0d21;letter-spacing:2px;">RAJBHOG Support</h2>
                        <p>Hi <b>%s</b>,</p>
                        <p>Your support request regarding <b>"%s"</b> has been <span style="color:%s;"><b>%s</b></span>.</p>
                        <div style="background:#ffffff;padding:14px;border-radius:12px;border:1px solid #eadfce;margin:16px 0;">
                            <b>Resolution:</b><br/>%s
                        </div>
                        <p style="margin-top:18px;font-size:13px;color:#6b585d;">If you still need help, reply via RAJBHOG Support or email rajbhogstore@gmail.com.</p>
                        <p style="margin-top:16px;">Regards,<br/><b>RAJBHOG Support Team</b></p>
                    </div>
                    """.formatted(
                    escapeHtml(name),
                    escapeHtml(ticketSubject),
                    statusColor,
                    escapeHtml(status),
                    escapeHtml(resolutionMessage));

            sendHtmlEmail(to, subject, htmlContent);
        } catch (Exception ex) {
            ex.printStackTrace();
            throw new RuntimeException("TICKET EMAIL FAILED: " + ex.getMessage());
        }
    }

    // ---------- ORDER PLACED / CONFIRMED EMAIL ----------
    @Override
    @Async("emailExecutor")
    public void sendOrderPlacedEmail(OrderEmailDto dto) {
        try {
            String html = applyOrderPlaceholders(loadTemplate("email/order-placed.html"), dto);
            byte[] pdf = invoiceService.generateInvoiceFromDto(dto);

            brevoEmailService.sendEmailWithAttachment(
                    dto.getCustomerEmail(),
                    "Order Confirmed #" + dto.getOrderNumber() + " | Invoice Attached",
                    html,
                    pdf,
                    "Invoice-" + dto.getOrderNumber() + ".pdf");
        } catch (Exception ex) {
            ex.printStackTrace();
            throw new EmailSendException("Failed to send order email");
        }
    }

    // ---------- ORDER DELIVERED EMAIL ----------
    @Override
    @Async("emailExecutor")
    public void sendOrderDeliveredEmail(OrderEmailDto dto) {
        try {
            String html = applyOrderPlaceholders(loadTemplate("email/order-delivered.html"), dto);
            byte[] pdf = invoiceService.generateInvoiceFromDto(dto);

            brevoEmailService.sendEmailWithAttachment(
                    dto.getCustomerEmail(),
                    "Order Delivered #" + dto.getOrderNumber() + " | Final Invoice",
                    html,
                    pdf,
                    "Invoice-" + dto.getOrderNumber() + ".pdf");
        } catch (Exception ex) {
            ex.printStackTrace();
            throw new EmailSendException("Failed to send delivered email");
        }
    }

    // ---------- DELIVERY PARTNER WELCOME EMAIL ----------
    @Override
    @Async("emailExecutor")
    public void sendRiderWelcomeEmail(
            String toEmail,
            String riderName,
            String vehicleType,
            String vehicleNumber,
            BigDecimal monthlySalary,
            BigDecimal perDeliveryIncentive) {
        try {
            String cleanUrl = (frontendUrl != null && frontendUrl.endsWith("/"))
                    ? frontendUrl.substring(0, frontendUrl.length() - 1)
                    : (frontendUrl != null ? frontendUrl : "https://rajbhog-store.netlify.app");
            String safeName = (riderName != null && !riderName.isBlank()) ? riderName.trim() : "Partner";
            String vehicle = (vehicleType != null && !vehicleType.isBlank())
                    ? vehicleType.trim().replace('_', ' ')
                    : "Two-Wheeler";
            if (vehicleNumber != null && !vehicleNumber.isBlank()) {
                vehicle = vehicle + " (" + vehicleNumber.trim().toUpperCase() + ")";
            }

            String html = loadTemplate("email/rider-welcome-email.html")
                    .replace("{{FRONTEND_URL}}", cleanUrl)
                    .replace("{{RIDER_NAME}}", escapeHtml(safeName))
                    .replace("{{RIDER_EMAIL}}", escapeHtml(toEmail))
                    .replace("{{VEHICLE_INFO}}", escapeHtml(vehicle))
                    .replace("{{MONTHLY_SALARY}}", formatAmount(monthlySalary))
                    .replace("{{PER_DELIVERY_BONUS}}", formatAmount(perDeliveryIncentive))
                    .replace("{{YEAR}}", String.valueOf(Year.now().getValue()));

            sendHtmlEmail(
                    toEmail,
                    "Welcome to the RAJBHOG Family, " + safeName + "! ❤️",
                    html);
        } catch (Exception ex) {
            // Do not fail rider onboarding if email delivery encounters an error
            ex.printStackTrace();
        }
    }

    // ---------- DELIVERY PARTNER SALARY / PAYOUT EMAIL WITH SLIP PDF ----------
    @Override
    @Async("emailExecutor")
    public void sendSalaryPayoutEmail(
            String toEmail,
            String riderName,
            String slipNo,
            String periodLabel,
            String payoutType,
            String paymentMethod,
            String transactionRef,
            BigDecimal amount,
            String destinationDetails,
            byte[] slipPdf) {
        try {
            String cleanUrl = (frontendUrl != null && frontendUrl.endsWith("/"))
                    ? frontendUrl.substring(0, frontendUrl.length() - 1)
                    : (frontendUrl != null ? frontendUrl : "https://rajbhog-store.netlify.app");
            String safeName = escapeHtml(riderName != null && !riderName.isBlank() ? riderName : "Partner");
            String safeType = escapeHtml(payoutType != null ? payoutType.replace('_', ' ') : "SALARY");
            String safeMethod = escapeHtml(paymentMethod != null ? paymentMethod.replace('_', ' ') : "BANK TRANSFER");
            String safePeriod = escapeHtml(periodLabel != null ? periodLabel : "Current Month");
            String safeRef = (transactionRef != null && !transactionRef.isBlank()) ? escapeHtml(transactionRef) : "—";
            String safeDest = (destinationDetails != null && !destinationDetails.isBlank()) ? escapeHtml(destinationDetails) : "Recorded by Store Admin";

            String html = """
                    <div style="background:#f7f1e8;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1e0d12;">
                      <table role="presentation" cellpadding="0" cellspacing="0" width="100%%" style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #eadfce;border-radius:18px;overflow:hidden;">
                        <tr>
                          <td style="background:#4c0d21;padding:24px 28px;border-bottom:4px solid #d4961a;">
                            <img src="%s/email/rajbhog-logo.png" alt="RAJBHOG" width="56" height="56" style="display:inline-block;vertical-align:middle;margin-right:12px;border:0;" />
                            <span style="display:inline-block;vertical-align:middle;">
                              <div style="font-size:24px;font-weight:800;letter-spacing:5px;color:#fde68a;">RAJBHOG</div>
                              <div style="margin-top:2px;font-size:11.5px;font-weight:600;color:#f5d0c5;letter-spacing:0.4px;">&#2332;&#2379; &#2349;&#2368; &#2326;&#2366;&#2319;, &#2342;&#2379;&#2360;&#2381;&#2340; &#2348;&#2344; &#2332;&#2366;&#2319;</div>
                              <div style="margin-top:5px;font-size:11px;font-weight:700;letter-spacing:2px;color:#ffffff;text-transform:uppercase;">Delivery Partner Payout &amp; Salary Slip</div>
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:26px 28px;">
                            <p style="margin:0 0 10px;font-size:15px;color:#1e0d12;">Hi <strong>%s</strong>,</p>
                            <p style="margin:0 0 18px;font-size:13.5px;line-height:1.55;color:#5e494f;">
                              Your <strong>%s</strong> payout for <strong>%s</strong> has been processed. Please find your official salary slip PDF attached to this email and also available anytime in your Delivery Partner dashboard.
                            </p>
                            <div style="background:#ecfdf3;border:1px solid #bbf7d0;border-radius:14px;padding:16px 18px;margin-bottom:18px;">
                              <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;color:#15803d;text-transform:uppercase;">Amount Disbursed</div>
                              <div style="font-size:28px;font-weight:800;color:#15803d;margin-top:4px;">&#8377;%s</div>
                              <div style="font-size:12px;color:#166534;margin-top:3px;">Slip No: <strong>%s</strong> &nbsp;·&nbsp; Status: <strong>PAID</strong></div>
                            </div>
                            <table role="presentation" cellpadding="0" cellspacing="0" width="100%%" style="background:#fcf8f2;border:1px solid #eadfce;border-radius:12px;border-collapse:collapse;">
                              <tr>
                                <td style="padding:10px 14px;font-size:12.5px;color:#766267;border-bottom:1px solid #efe5d8;">Period</td>
                                <td align="right" style="padding:10px 14px;font-size:12.5px;font-weight:700;color:#1e0d12;border-bottom:1px solid #efe5d8;">%s</td>
                              </tr>
                              <tr>
                                <td style="padding:10px 14px;font-size:12.5px;color:#766267;border-bottom:1px solid #efe5d8;">Payout Type</td>
                                <td align="right" style="padding:10px 14px;font-size:12.5px;font-weight:700;color:#1e0d12;border-bottom:1px solid #efe5d8;">%s</td>
                              </tr>
                              <tr>
                                <td style="padding:10px 14px;font-size:12.5px;color:#766267;border-bottom:1px solid #efe5d8;">Payment Mode</td>
                                <td align="right" style="padding:10px 14px;font-size:12.5px;font-weight:700;color:#1e0d12;border-bottom:1px solid #efe5d8;">%s</td>
                              </tr>
                              <tr>
                                <td style="padding:10px 14px;font-size:12.5px;color:#766267;border-bottom:1px solid #efe5d8;">Account / UPI</td>
                                <td align="right" style="padding:10px 14px;font-size:12.5px;font-weight:700;color:#1e0d12;border-bottom:1px solid #efe5d8;">%s</td>
                              </tr>
                              <tr>
                                <td style="padding:10px 14px;font-size:12.5px;color:#766267;">Transaction Ref</td>
                                <td align="right" style="padding:10px 14px;font-size:12.5px;font-weight:700;color:#4c0d21;">%s</td>
                              </tr>
                            </table>
                            <div style="margin-top:22px;text-align:center;">
                              <a href="%s/delivery/earnings" style="display:inline-block;padding:12px 26px;background:#4c0d21;color:#fde68a;font-size:13px;font-weight:700;text-decoration:none;border-radius:999px;">
                                View Earnings &amp; Salary Slips
                              </a>
                            </div>
                          </td>
                        </tr>
                        <tr>
                          <td style="background:#fcf8f2;padding:14px 28px;border-top:1px solid #eadfce;text-align:center;font-size:11.5px;color:#766267;">
                            Thank you for delivering freshness with RAJBHOG! &nbsp;·&nbsp; &copy; %d RAJBHOG Store
                          </td>
                        </tr>
                      </table>
                    </div>
                    """.formatted(
                    cleanUrl,
                    safeName,
                    safeType,
                    safePeriod,
                    formatAmount(amount),
                    escapeHtml(slipNo),
                    safePeriod,
                    safeType,
                    safeMethod,
                    safeDest,
                    safeRef,
                    cleanUrl,
                    Year.now().getValue());

            brevoEmailService.sendEmailWithAttachment(
                    toEmail,
                    "RAJBHOG Salary Slip (" + slipNo + ") · ₹" + formatAmount(amount) + " Paid",
                    html,
                    slipPdf,
                    "Salary-" + slipNo + ".pdf");
        } catch (Exception ex) {
            // Log error without breaking payout recording
            ex.printStackTrace();
        }
    }

    // ---------- TEMPLATE PLACEHOLDERS ----------
    private String applyOrderPlaceholders(String template, OrderEmailDto dto) {
        String customerName = (dto.getCustomerName() != null && !dto.getCustomerName().isBlank())
                ? dto.getCustomerName()
                : "Valued Customer";
        String paymentMethod = formatPaymentMethod(dto.getPaymentMethod());
        String paymentStatus = resolvePaymentStatus(dto);
        String deliveryLabel = isZero(dto.getDelivery())
                ? "FREE"
                : "&#8377;" + formatAmount(dto.getDelivery());

        String cleanFrontendUrl = frontendUrl != null && frontendUrl.endsWith("/")
                ? frontendUrl.substring(0, frontendUrl.length() - 1)
                : (frontendUrl != null ? frontendUrl : "https://rajbhog-store.netlify.app");

        String paidStampHtml = "PAID".equalsIgnoreCase(paymentStatus)
                ? """
                  <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:12px auto 0;">
                    <tr>
                      <td align="center" bgcolor="#DCFCE7" style="background-color:#DCFCE7;border:2px dashed #16A34A;border-radius:10px;padding:7px 20px;">
                        <span style="font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#14532D;">
                          &#10003;&nbsp; RAJBHOG &middot; PAID
                        </span>
                      </td>
                    </tr>
                  </table>
                  """
                : "";

        return template
                .replace("{{FRONTEND_URL}}", cleanFrontendUrl)
                .replace("{{PAID_STAMP}}", paidStampHtml)
                .replace("{{CUSTOMER_NAME}}", escapeHtml(customerName))
                .replace("{{ORDER_NUMBER}}", escapeHtml(nullToEmpty(dto.getOrderNumber())))
                .replace("{{PAYMENT_METHOD}}", escapeHtml(paymentMethod))
                .replace("{{PAYMENT_STATUS}}", escapeHtml(paymentStatus))
                .replace("{{ITEMS}}", buildItemsHtml(dto))
                .replace("{{SUBTOTAL}}", formatAmount(dto.getSubtotal()))
                .replace("{{DELIVERY}}", deliveryLabel)
                .replace("{{DISCOUNT}}", formatAmount(dto.getDiscount()))
                .replace("{{TOTAL}}", formatAmount(dto.getTotal()))
                .replace("{{ADDRESS}}", escapeHtml(
                        (dto.getAddress() != null && !dto.getAddress().isBlank())
                                ? dto.getAddress()
                                : "Address on file"))
                .replace("{{YEAR}}", String.valueOf(Year.now().getValue()));
    }

    // ---------- COMMON EMAIL METHOD ----------
    private void sendHtmlEmail(String to, String subject, String html) {
        brevoEmailService.sendEmail(to, subject, html);
    }

    // ---------- TEMPLATE LOADER (CACHED IN MEMORY) ----------
    private String loadTemplate(String path) {
        return TEMPLATE_CACHE.computeIfAbsent(path, p -> {
            try (InputStream is = new ClassPathResource(p).getInputStream()) {
                return new String(is.readAllBytes(), StandardCharsets.UTF_8);
            } catch (Exception ex) {
                throw new EmailSendException();
            }
        });
    }

    // ---------- ITEMS HTML BUILDER (4 columns, inline styles) ----------
    private String buildItemsHtml(OrderEmailDto dto) {
        if (dto.getItems() == null || dto.getItems().isEmpty()) {
            return """
                    <tr>
                        <td colspan="4" style="padding:16px;text-align:center;color:#766267;font-size:13px;background:#ffffff;">
                            No items found
                        </td>
                    </tr>
                    """;
        }

        StringBuilder items = new StringBuilder();
        for (int i = 0; i < dto.getItems().size(); i++) {
            OrderEmailDto.Item item = dto.getItems().get(i);
            String rowBg = (i % 2 == 0) ? "#ffffff" : "#fcf8f2";
            String borderBottom = (i < dto.getItems().size() - 1)
                    ? "border-bottom:1px solid #efe5d8;"
                    : "";

            items.append("""
                    <tr style="background:%s;">
                        <td style="padding:12px 14px;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:700;color:#1e0d12;%s">
                            %s
                        </td>
                        <td align="center" style="padding:12px 10px;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:600;color:#5e494f;%swhite-space:nowrap;">
                            %s
                        </td>
                        <td align="center" style="padding:12px 10px;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:700;color:#1e0d12;%swhite-space:nowrap;">
                            %d
                        </td>
                        <td align="right" style="padding:12px 14px;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:800;color:#4c0d21;%swhite-space:nowrap;">
                            &#8377;%s
                        </td>
                    </tr>
                    """.formatted(
                    rowBg,
                    borderBottom,
                    escapeHtml(nullToEmpty(item.getName())),
                    borderBottom,
                    escapeHtml((item.getUnit() != null && !item.getUnit().isBlank()) ? item.getUnit() : "—"),
                    borderBottom,
                    item.getQuantity(),
                    borderBottom,
                    formatAmount(item.getPrice())));
        }
        return items.toString();
    }

    private String formatPaymentMethod(PaymentMethod method) {
        if (method == null) return "Cash on Delivery";
        return switch (method) {
            case COD -> "Cash on Delivery";
            case UPI -> "UPI";
            case CARD -> "Credit / Debit Card";
            case NET_BANKING -> "Net Banking";
            case WALLET -> "RAJBHOG Wallet";
        };
    }

    private String resolvePaymentStatus(OrderEmailDto dto) {
        if (dto.getPaymentStatus() != null) {
            return dto.getPaymentStatus().name();
        }
        if (dto.getPaymentMethod() != null && dto.getPaymentMethod() != PaymentMethod.COD) {
            return "PAID";
        }
        return "PENDING";
    }

    private String formatAmount(BigDecimal value) {
        if (value == null) return "0.00";
        return String.format("%.2f", value);
    }

    private boolean isZero(BigDecimal value) {
        return value == null || value.compareTo(BigDecimal.ZERO) == 0;
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    @Override
    @Async("emailExecutor")
    public void sendPromotionalCampaignEmail(
            String toEmail,
            String customerName,
            String campaignType,
            String subject,
            String title,
            String messageBody,
            String couponCode,
            String discountLabel
    ) {
        if (toEmail == null || toEmail.isBlank()) return;
        String safeName = escapeHtml((customerName != null && !customerName.isBlank()) ? customerName : "Valued Customer");
        String safeBadge = escapeHtml(campaignType != null ? campaignType.replace('_', ' ') : "SPECIAL OFFER");
        String safeTitle = escapeHtml(title != null ? title : "Special Savings at RAJBHOG");
        String safeBody = escapeHtml(messageBody != null ? messageBody : "").replace("\n", "<br/>");
        String safeCoupon = (couponCode != null && !couponCode.isBlank()) ? escapeHtml(couponCode.trim().toUpperCase()) : "";
        String safeDiscount = (discountLabel != null && !discountLabel.isBlank()) ? escapeHtml(discountLabel.trim()) : "";

        String couponHtml = safeCoupon.isEmpty() ? "" : """
                <div style="margin:18px 0;background:#fff8eb;border:1.5px dashed #c88f19;border-radius:14px;padding:16px 18px;text-align:center;">
                  <div style="font-size:11px;font-weight:800;letter-spacing:1.5px;color:#7a4f06;text-transform:uppercase;">%s</div>
                  <div style="margin-top:6px;font-size:24px;font-weight:800;letter-spacing:3px;color:#4c0d21;">%s</div>
                  <div style="margin-top:4px;font-size:12px;color:#6c575e;">Apply this code at checkout to claim your discount</div>
                </div>
                """.formatted(safeDiscount.isEmpty() ? "EXCLUSIVE COUPON CODE" : safeDiscount, safeCoupon);

        String html = """
                <div style="background:#f7f1e8;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1e0d12;">
                  <table role="presentation" cellpadding="0" cellspacing="0" width="100%%" style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #eadfce;border-radius:18px;overflow:hidden;">
                    <tr>
                      <td style="background:#4c0d21;padding:24px 28px;border-bottom:4px solid #d4961a;">
                        <img src="%s/email/rajbhog-logo.png" alt="RAJBHOG" width="56" height="56" style="display:inline-block;vertical-align:middle;margin-right:12px;border:0;" />
                        <span style="display:inline-block;vertical-align:middle;">
                          <div style="font-size:24px;font-weight:800;letter-spacing:5px;color:#fde68a;">RAJBHOG</div>
                          <div style="margin-top:2px;font-size:11.5px;font-weight:600;color:#f5d0c5;letter-spacing:0.4px;">&#2332;&#2379; &#2349;&#2368; &#2326;&#2366;&#2319;, &#2342;&#2379;&#2360;&#2381;&#2340; &#2348;&#2344; &#2332;&#2366;&#2319;</div>
                          <div style="margin-top:5px;font-size:11px;font-weight:700;letter-spacing:2px;color:#ffffff;text-transform:uppercase;">%s</div>
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:26px 28px;">
                        <h2 style="margin:0 0 10px;font-size:20px;color:#4c0d21;">%s</h2>
                        <p style="margin:0 0 12px;font-size:14px;color:#1e0d12;">Namaste <strong>%s</strong>,</p>
                        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a3a3f;">%s</p>
                        %s
                        <div style="margin-top:20px;text-align:center;">
                          <a href="%s/user/categories" style="display:inline-block;padding:12px 28px;background:#4c0d21;color:#fde68a;font-size:13px;font-weight:800;text-decoration:none;border-radius:999px;">
                            Shop Fresh Essentials Now
                          </a>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td style="background:#fcf8f2;padding:14px 28px;border-top:1px solid #eadfce;text-align:center;font-size:11.5px;color:#766267;">
                        Your Trusted Neighbourhood Kirana &nbsp;·&nbsp; &copy; %d RAJBHOG Store
                      </td>
                    </tr>
                  </table>
                </div>
                """.formatted(
                (frontendUrl != null && frontendUrl.endsWith("/")) ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl,
                safeBadge,
                safeTitle,
                safeName,
                safeBody,
                couponHtml,
                frontendUrl,
                java.time.Year.now().getValue()
        );

        try {
            brevoEmailService.sendEmail(toEmail, subject != null ? subject : safeTitle, html);
        } catch (Exception ex) {
            System.err.println("CAMPAIGN EMAIL FAILED for " + toEmail + ": " + ex.getMessage());
        }
    }

    @Override
    @Async("emailExecutor")
    public void sendWinbackWalletCreditEmail(
            String toEmail,
            String customerName,
            BigDecimal amount,
            int validDays,
            String expiryDateLabel
    ) {
        if (toEmail == null || toEmail.isBlank()) return;
        String safeName = escapeHtml((customerName != null && !customerName.isBlank()) ? customerName : "Valued Customer");
        String amtStr = formatAmount(amount);
        String safeExpiry = escapeHtml(expiryDateLabel != null ? expiryDateLabel : "soon");

        String html = """
                <div style="background:#f7f1e8;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1e0d12;">
                  <table role="presentation" cellpadding="0" cellspacing="0" width="100%%" style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #eadfce;border-radius:18px;overflow:hidden;">
                    <tr>
                      <td style="background:#4c0d21;padding:24px 28px;border-bottom:4px solid #d4961a;">
                        <img src="%s/email/rajbhog-logo.png" alt="RAJBHOG" width="56" height="56" style="display:inline-block;vertical-align:middle;margin-right:12px;border:0;" />
                        <span style="display:inline-block;vertical-align:middle;">
                          <div style="font-size:24px;font-weight:800;letter-spacing:5px;color:#fde68a;">RAJBHOG</div>
                          <div style="margin-top:2px;font-size:11.5px;font-weight:600;color:#f5d0c5;letter-spacing:0.4px;">&#2332;&#2379; &#2349;&#2368; &#2326;&#2366;&#2319;, &#2342;&#2379;&#2360;&#2381;&#2340; &#2348;&#2344; &#2332;&#2366;&#2319;</div>
                          <div style="margin-top:5px;font-size:11px;font-weight:700;letter-spacing:2px;color:#ffffff;text-transform:uppercase;">Wallet Bonus Credited</div>
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:26px 28px;">
                        <p style="margin:0 0 10px;font-size:15px;color:#1e0d12;">Namaste <strong>%s</strong>,</p>
                        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a3a3f;">
                          We have missed your kitchen orders! As a special welcome-back gift, we have credited bonus money directly to your <strong>RAJBHOG Wallet</strong>.
                        </p>
                        <div style="background:#ecfdf3;border:1.5px solid #86efac;border-radius:14px;padding:18px;text-align:center;margin-bottom:18px;">
                          <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;color:#15803d;text-transform:uppercase;">Credited To Your Wallet</div>
                          <div style="font-size:30px;font-weight:800;color:#15803d;margin-top:4px;">&#8377;%s</div>
                          <div style="font-size:12px;color:#166534;margin-top:4px;">Valid for <strong>%d days</strong> (Expires on <strong>%s</strong>)</div>
                        </div>
                        <p style="margin:0 0 18px;font-size:13px;color:#6c575e;line-height:1.5;">
                          Use this wallet balance on your next grocery order before <strong>%s</strong> — unused bonus balance will automatically expire after the validity period.
                        </p>
                        <div style="text-align:center;">
                          <a href="%s/user/wallet" style="display:inline-block;padding:12px 28px;background:#4c0d21;color:#fde68a;font-size:13px;font-weight:800;text-decoration:none;border-radius:999px;">
                            Use Wallet Balance Now
                          </a>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td style="background:#fcf8f2;padding:14px 28px;border-top:1px solid #eadfce;text-align:center;font-size:11.5px;color:#766267;">
                        Fresh groceries delivered from Nokha &nbsp;·&nbsp; &copy; %d RAJBHOG Store
                      </td>
                    </tr>
                  </table>
                </div>
                """.formatted(
                (frontendUrl != null && frontendUrl.endsWith("/")) ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl,
                safeName,
                amtStr,
                validDays,
                safeExpiry,
                safeExpiry,
                frontendUrl,
                java.time.Year.now().getValue()
        );

        try {
            brevoEmailService.sendEmail(
                    toEmail,
                    "₹" + amtStr + " Bonus Credited to Your RAJBHOG Wallet (Valid " + validDays + " Days)!",
                    html
            );
        } catch (Exception ex) {
            System.err.println("WINBACK WALLET EMAIL FAILED for " + toEmail + ": " + ex.getMessage());
        }
    }

    private String escapeHtml(String input) {
        if (input == null) return "";
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
