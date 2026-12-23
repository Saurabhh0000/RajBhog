package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;

import org.springframework.stereotype.Service;

import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.io.source.ByteArrayOutputStream;
import com.itextpdf.kernel.colors.Color;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.layout.properties.VerticalAlignment;
import com.rajbhog.entity.DeliveryPayout;
import com.rajbhog.entity.User;
import com.rajbhog.service.SalarySlipService;

@Service
public class SalarySlipServiceImpl implements SalarySlipService {

    private static final Color MAROON = new DeviceRgb(76, 13, 33);       // #4c0d21
    private static final Color MAROON_SOFT = new DeviceRgb(109, 20, 49); // #6d1431
    private static final Color GOLD = new DeviceRgb(212, 150, 26);       // #d4961a
    private static final Color GOLD_LIGHT = new DeviceRgb(253, 230, 138);// #fde68a
    private static final Color CREAM = new DeviceRgb(252, 248, 242);     // #fcf8f2
    private static final Color BORDER = new DeviceRgb(234, 223, 206);    // #eadfce
    private static final Color INK = new DeviceRgb(30, 13, 18);          // #1e0d12
    private static final Color MUTED = new DeviceRgb(118, 98, 103);      // #766267
    private static final Color GREEN = new DeviceRgb(21, 128, 61);       // #15803d
    private static final Color GREEN_BG = new DeviceRgb(236, 253, 243);  // #ecfdf3
    private static final Color WHITE = new DeviceRgb(255, 255, 255);

    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    @Override
    public byte[] generateSalarySlipPdf(
            DeliveryPayout payout,
            String riderPhone,
            long fullDays,
            long halfDays,
            long absentDays,
            int attendancePercent,
            long deliveredThisMonth,
            double averageRating,
            long ratingCount) {

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdf = new PdfDocument(writer);
            Document doc = new Document(pdf, PageSize.A4);
            doc.setMargins(32, 34, 30, 34);

            PdfFont regular = PdfFontFactory.createFont(StandardFonts.HELVETICA);
            PdfFont bold = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);

            User rider = payout.getDeliveryBoy();
            String slipNo = "SLIP-" + String.format("%05d", payout.getId() != null ? payout.getId() : 0);
            String paidDateStr = payout.getPaidAt() != null ? payout.getPaidAt().format(DATE_FMT) : "—";
            String periodLabel = nvl(payout.getPeriodLabel(), "Current Month");
            String payType = nvl(payout.getPayoutType(), "SALARY").replace('_', ' ');
            String payMethod = nvl(payout.getPaymentMethod(), "BANK_TRANSFER").replace('_', ' ');
            String ref = nvl(payout.getTransactionRef(), "—");

            BigDecimal amount = safe(payout.getAmount());
            BigDecimal baseSalary = safe(rider.getMonthlySalary());
            BigDecimal perDelivery = safe(rider.getPerDeliveryIncentive());
            BigDecimal estIncentive = perDelivery.multiply(BigDecimal.valueOf(deliveredThisMonth));

            /* ── HEADER BANNER ── */
            Table banner = new Table(UnitValue.createPercentArray(new float[]{62, 38}))
                    .useAllAvailableWidth()
                    .setBackgroundColor(MAROON);

            banner.addCell(new Cell()
                    .add(p("RAJBHOG", bold, 22f, GOLD_LIGHT).setCharacterSpacing(3.5f))
                    .add(p("DELIVERY PARTNER PAYOUT & SALARY SLIP", bold, 8f, WHITE).setCharacterSpacing(1.4f).setMarginTop(3f))
                    .add(p("Nokha, Sasaram, Rohtas, Bihar — 802215  |  rajbhogstore@gmail.com", regular, 7.6f, new DeviceRgb(245, 229, 234)).setMarginTop(4f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(20f));

            banner.addCell(new Cell()
                    .add(p("PAY SLIP NO.", bold, 7f, GOLD_LIGHT).setCharacterSpacing(1f).setTextAlignment(TextAlignment.RIGHT))
                    .add(p(slipNo, bold, 14f, WHITE).setTextAlignment(TextAlignment.RIGHT).setMarginTop(2f))
                    .add(p("Period: " + periodLabel, bold, 8.6f, GOLD_LIGHT).setTextAlignment(TextAlignment.RIGHT).setMarginTop(6f))
                    .add(p("Paid: " + paidDateStr, regular, 7.4f, WHITE).setTextAlignment(TextAlignment.RIGHT).setMarginTop(2f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(20f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            doc.add(banner);

            // Thin gold divider strip
            Table goldLine = new Table(1).useAllAvailableWidth();
            goldLine.addCell(new Cell().setHeight(3.5f).setBackgroundColor(GOLD).setBorder(Border.NO_BORDER));
            doc.add(goldLine);

            /* ── PAID HIGHLIGHT STRIP ── */
            Table netStrip = new Table(UnitValue.createPercentArray(new float[]{60, 40}))
                    .useAllAvailableWidth()
                    .setBackgroundColor(GREEN_BG)
                    .setBorder(new SolidBorder(new DeviceRgb(187, 247, 208), 1f))
                    .setMarginTop(16f);

            netStrip.addCell(new Cell()
                    .add(p("NET PAYOUT DISBURSED (" + payType + ")", bold, 8.5f, GREEN).setCharacterSpacing(0.8f))
                    .add(p("Credited via " + payMethod + (ref.equals("—") ? "" : "  ·  Ref: " + ref), regular, 8.4f, INK).setMarginTop(3f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(14f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            netStrip.addCell(new Cell()
                    .add(p("Rs. " + fmtMoney(amount), bold, 21f, GREEN).setTextAlignment(TextAlignment.RIGHT))
                    .add(p("STATUS: PAID", bold, 7.5f, GREEN).setTextAlignment(TextAlignment.RIGHT).setCharacterSpacing(1f).setMarginTop(2f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(14f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            doc.add(netStrip);

            /* ── RIDER DETAILS & PAYMENT DESTINATION ── */
            Table infoGrid = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .useAllAvailableWidth()
                    .setMarginTop(16f);

            Cell riderCell = new Cell()
                    .setBackgroundColor(CREAM)
                    .setBorder(new SolidBorder(BORDER, 0.9f))
                    .setPadding(13f);
            riderCell.add(p("DELIVERY PARTNER DETAILS", bold, 7.5f, MAROON_SOFT).setCharacterSpacing(0.9f).setMarginBottom(6f));
            riderCell.add(kv("Partner Name", nvl(rider.getFullName(), "—"), regular, bold));
            riderCell.add(kv("Partner ID", "RB-RIDER-" + String.format("%03d", rider.getId() != null ? rider.getId() : 0), regular, bold));
            riderCell.add(kv("Email", nvl(rider.getEmail(), "—"), regular, bold));
            riderCell.add(kv("Phone", nvl(riderPhone, "—"), regular, bold));
            riderCell.add(kv("Vehicle", nvl(rider.getVehicleType(), "—")
                    + (rider.getVehicleNumber() != null && !rider.getVehicleNumber().isBlank() ? " (" + rider.getVehicleNumber() + ")" : ""), regular, bold));
            if (rider.getDrivingLicenseNumber() != null && !rider.getDrivingLicenseNumber().isBlank()) {
                riderCell.add(kv("Driving License", rider.getDrivingLicenseNumber(), regular, bold));
            }
            infoGrid.addCell(riderCell);

            Cell payCell = new Cell()
                    .setBackgroundColor(CREAM)
                    .setBorder(new SolidBorder(BORDER, 0.9f))
                    .setPadding(13f);
            payCell.add(p("PAYMENT & ACCOUNT DETAILS", bold, 7.5f, MAROON_SOFT).setCharacterSpacing(0.9f).setMarginBottom(6f));
            payCell.add(kv("Payment Mode", payMethod, regular, bold));
            payCell.add(kv("Transaction Ref", ref, regular, bold));
            if ("UPI".equalsIgnoreCase(payout.getPaymentMethod())) {
                payCell.add(kv("UPI ID", nvl(rider.getUpiId(), "Not provided"), regular, bold));
            } else if ("BANK_TRANSFER".equalsIgnoreCase(payout.getPaymentMethod())) {
                payCell.add(kv("Account Holder", nvl(rider.getBankAccountHolder(), nvl(rider.getFullName(), "—")), regular, bold));
                payCell.add(kv("Bank Name", nvl(rider.getBankName(), "Not provided"), regular, bold));
                payCell.add(kv("Account Number", nvl(rider.getBankAccountNumber(), "Not provided"), regular, bold));
                payCell.add(kv("IFSC Code", nvl(rider.getBankIfsc(), "Not provided"), regular, bold));
            } else {
                payCell.add(kv("Disbursement", "Cash Paid In-Person at Store", regular, bold));
            }
            payCell.add(kv("Processed By", nvl(payout.getPaidBy(), "Store Admin"), regular, bold));
            infoGrid.addCell(payCell);

            doc.add(infoGrid);

            /* ── EARNINGS & PAYOUT BREAKDOWN TABLE ── */
            doc.add(p("PAYOUT SUMMARY & REFERENCE EARNINGS", bold, 8.2f, MAROON)
                    .setCharacterSpacing(0.9f)
                    .setMarginTop(18f)
                    .setMarginBottom(6f));

            Table earnings = new Table(UnitValue.createPercentArray(new float[]{52, 24, 24}))
                    .useAllAvailableWidth()
                    .setBorder(new SolidBorder(BORDER, 0.9f));

            earnings.addHeaderCell(th("COMPONENT", bold, TextAlignment.LEFT));
            earnings.addHeaderCell(th("DETAIL", bold, TextAlignment.CENTER));
            earnings.addHeaderCell(th("AMOUNT (Rs.)", bold, TextAlignment.RIGHT));

            addEarningRow(earnings, "Base Monthly Salary (Fixed Reference)", "Monthly", fmtMoney(baseSalary), false, regular, bold);
            addEarningRow(earnings, "Per-Delivery Incentive Reference",
                    deliveredThisMonth + " x Rs." + fmtMoney(perDelivery), fmtMoney(estIncentive), true, regular, bold);
            addEarningRow(earnings, "This Transaction — " + payType, periodLabel, fmtMoney(amount), false, regular, bold);

            // Total Paid Row
            earnings.addCell(new Cell(1, 2)
                    .add(p("TOTAL AMOUNT PAID IN THIS SLIP", bold, 9.5f, MAROON))
                    .setBackgroundColor(new DeviceRgb(250, 237, 241))
                    .setBorder(Border.NO_BORDER)
                    .setBorderTop(new SolidBorder(MAROON, 1.2f))
                    .setPadding(10f));
            earnings.addCell(new Cell()
                    .add(p("Rs. " + fmtMoney(amount), bold, 11f, MAROON).setTextAlignment(TextAlignment.RIGHT))
                    .setBackgroundColor(new DeviceRgb(250, 237, 241))
                    .setBorder(Border.NO_BORDER)
                    .setBorderTop(new SolidBorder(MAROON, 1.2f))
                    .setPadding(10f));

            doc.add(earnings);

            /* ── ATTENDANCE & PERFORMANCE SNAPSHOT ── */
            doc.add(p("ATTENDANCE & PERFORMANCE SNAPSHOT (8-HOUR SHIFT)", bold, 8.2f, MAROON)
                    .setCharacterSpacing(0.9f)
                    .setMarginTop(18f)
                    .setMarginBottom(6f));

            Table perf = new Table(UnitValue.createPercentArray(new float[]{25, 25, 25, 25}))
                    .useAllAvailableWidth();
            perf.addCell(statBox("ATTENDANCE", attendancePercent + "%",
                    fullDays + "F · " + halfDays + "H · " + absentDays + "A", regular, bold, GREEN));
            perf.addCell(statBox("DELIVERIES", String.valueOf(deliveredThisMonth),
                    "Completed this month", regular, bold, MAROON_SOFT));
            perf.addCell(statBox("CUSTOMER RATING",
                    ratingCount > 0 ? String.format("%.1f / 5", averageRating) : "N/A",
                    ratingCount + " review(s)", regular, bold, GOLD));
            perf.addCell(statBox("PAY PERIOD", periodLabel,
                    payType, regular, bold, INK));
            doc.add(perf);

            /* ── NOTES / REMARKS ── */
            if (payout.getNotes() != null && !payout.getNotes().isBlank()) {
                Table notesBox = new Table(1).useAllAvailableWidth()
                        .setBackgroundColor(CREAM)
                        .setBorder(new SolidBorder(BORDER, 0.9f))
                        .setMarginTop(16f);
                notesBox.addCell(new Cell()
                        .add(p("ADMIN REMARKS / NOTES", bold, 7.2f, MAROON_SOFT).setCharacterSpacing(0.8f))
                        .add(p(payout.getNotes().trim(), regular, 8.6f, INK).setMarginTop(3f))
                        .setBorder(Border.NO_BORDER)
                        .setPadding(10f));
                doc.add(notesBox);
            }

            /* ── SIGNATURE & FOOTER ── */
            Table sig = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .useAllAvailableWidth()
                    .setMarginTop(28f);
            sig.addCell(new Cell()
                    .add(p("This is a computer-generated salary slip issued by RAJBHOG Store.", regular, 7.4f, MUTED))
                    .add(p("No physical signature is required.", regular, 7.4f, MUTED).setMarginTop(2f))
                    .setBorder(Border.NO_BORDER)
                    .setVerticalAlignment(VerticalAlignment.BOTTOM));
            sig.addCell(new Cell()
                    .add(p("For RAJBHOG Store", bold, 8.6f, MAROON).setTextAlignment(TextAlignment.RIGHT))
                    .add(p("Authorized Signatory · Payroll", regular, 7.4f, MUTED).setTextAlignment(TextAlignment.RIGHT).setMarginTop(16f))
                    .setBorder(Border.NO_BORDER));
            doc.add(sig);

            Table foot = new Table(1).useAllAvailableWidth()
                    .setMarginTop(14f)
                    .setBorderTop(new SolidBorder(BORDER, 0.9f));
            foot.addCell(new Cell()
                    .add(p("Thank you for your dedication and timely doorstep deliveries for RAJBHOG families!  |  Support: rajbhogstore@gmail.com  |  +91 98765 43210",
                            regular, 7.2f, MUTED).setTextAlignment(TextAlignment.CENTER))
                    .setBorder(Border.NO_BORDER)
                    .setPaddingTop(8f));
            doc.add(foot);

            doc.close();
            return baos.toByteArray();
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Failed to generate salary slip PDF: " + e.getMessage());
        }
    }

    private Cell th(String text, PdfFont bold, TextAlignment align) {
        return new Cell()
                .add(p(text, bold, 7.5f, WHITE).setCharacterSpacing(0.6f).setTextAlignment(align))
                .setBackgroundColor(MAROON)
                .setBorder(Border.NO_BORDER)
                .setPadding(8f);
    }

    private void addEarningRow(Table tbl, String label, String detail, String amt,
                               boolean alt, PdfFont regular, PdfFont bold) {
        Color bg = alt ? CREAM : WHITE;
        Border b = new SolidBorder(BORDER, 0.5f);
        tbl.addCell(new Cell().add(p(label, bold, 8.5f, INK)).setBackgroundColor(bg).setBorder(Border.NO_BORDER).setBorderBottom(b).setPadding(8f));
        tbl.addCell(new Cell().add(p(detail, regular, 8f, MUTED).setTextAlignment(TextAlignment.CENTER)).setBackgroundColor(bg).setBorder(Border.NO_BORDER).setBorderBottom(b).setPadding(8f));
        tbl.addCell(new Cell().add(p(amt, bold, 8.6f, INK).setTextAlignment(TextAlignment.RIGHT)).setBackgroundColor(bg).setBorder(Border.NO_BORDER).setBorderBottom(b).setPadding(8f));
    }

    private Cell statBox(String label, String value, String sub, PdfFont regular, PdfFont bold, Color accent) {
        return new Cell()
                .add(p(label, bold, 6.8f, MUTED).setCharacterSpacing(0.7f))
                .add(p(value, bold, 13f, accent).setMarginTop(3f))
                .add(p(sub, regular, 7f, MUTED).setMarginTop(2f))
                .setBackgroundColor(CREAM)
                .setBorder(new SolidBorder(BORDER, 0.9f))
                .setPadding(10f);
    }

    private Paragraph kv(String label, String val, PdfFont regular, PdfFont bold) {
        return new Paragraph()
                .add(new com.itextpdf.layout.element.Text(label + ": ").setFont(regular).setFontSize(8.2f).setFontColor(MUTED))
                .add(new com.itextpdf.layout.element.Text(val).setFont(bold).setFontSize(8.4f).setFontColor(INK))
                .setMarginTop(2.2f)
                .setMarginBottom(0);
    }

    private Paragraph p(String text, PdfFont font, float size, Color color) {
        return new Paragraph(text)
                .setFont(font)
                .setFontSize(size)
                .setFontColor(color)
                .setMarginTop(0)
                .setMarginBottom(0);
    }

    private String nvl(String s, String fallback) {
        return (s != null && !s.isBlank()) ? s.trim() : fallback;
    }

    private BigDecimal safe(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }

    private String fmtMoney(BigDecimal v) {
        return safe(v).setScale(2, RoundingMode.HALF_UP).toPlainString();
    }
}
