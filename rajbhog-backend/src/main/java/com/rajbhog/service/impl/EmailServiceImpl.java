package com.rajbhog.service.impl;

import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Year;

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

    private final InvoiceService invoiceService;
    private final BrevoEmailService brevoEmailService;

    @Value("${app.frontend-url:https://rajbhog-store.netlify.app}")
    private String frontendUrl;

    // ---------- OTP EMAIL ----------
    @Override
    public void sendOtpEmail(String toEmail, String otp) {
        try {
            String html = loadTemplate("email/otp-email.html")
                    .replace("{{OTP}}", otp)
                    .replace("{{YEAR}}", String.valueOf(Year.now().getValue()));

            sendHtmlEmail(toEmail, "Rajbhog OTP Verification", html);
        } catch (Exception ex) {
            ex.printStackTrace();
            throw new RuntimeException("OTP EMAIL FAILED: " + ex.getMessage());
        }
    }

    // ---------- WELCOME EMAIL ----------
    @Override
    public void sendWelcomeEmail(String toEmail) {
        try {
            String html = loadTemplate("email/welcome-email.html")
                    .replace("{{YEAR}}", String.valueOf(Year.now().getValue()));

            sendHtmlEmail(toEmail, "Welcome to Rajbhog", html);
        } catch (Exception ex) {
            ex.printStackTrace();
            throw new RuntimeException("WELCOME EMAIL FAILED: " + ex.getMessage());
        }
    }

    // ---------- TICKET UPDATE EMAIL ----------
    @Override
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
    @Async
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
    @Async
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

        return template
                .replace("{{FRONTEND_URL}}", cleanFrontendUrl)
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

    // ---------- TEMPLATE LOADER ----------
    private String loadTemplate(String path) {
        try (InputStream is = new ClassPathResource(path).getInputStream()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        } catch (Exception ex) {
            throw new EmailSendException();
        }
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
