package com.rajbhog.service.impl;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;

import org.springframework.stereotype.Service;

import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.io.source.ByteArrayOutputStream;
import com.itextpdf.kernel.colors.Color;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.geom.Rectangle;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.PdfCanvas;
import com.itextpdf.kernel.pdf.extgstate.PdfExtGState;
import com.itextpdf.kernel.pdf.xobject.PdfFormXObject;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Image;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.HorizontalAlignment;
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
            doc.setMargins(22, 28, 20, 28);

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

            Image logoImg = null;
            try (InputStream is = getClass().getClassLoader().getResourceAsStream("static/invoice/logo.png")) {
                if (is != null) {
                    logoImg = new Image(ImageDataFactory.create(is.readAllBytes()));
                }
            } catch (Exception ignored) {
            }

            Cell bannerLeft = new Cell()
                    .setBorder(Border.NO_BORDER)
                    .setPadding(15f);
            if (logoImg != null) {
                logoImg.scaleToFit(38f, 38f);
                bannerLeft.add(logoImg.setMarginBottom(4f));
            }
            bannerLeft
                    .add(p("RAJBHOG", bold, 22f, GOLD_LIGHT).setCharacterSpacing(3.5f))
                    .add(p("Everyday Kirana, Delivered with Care.  ·  DELIVERY PARTNER PAYOUT & SALARY SLIP", bold, 7.6f, WHITE).setCharacterSpacing(1.1f).setMarginTop(3f))
                    .add(p("Nokha, Sasaram, Rohtas, Bihar — 802215  |  GSTIN: 10AABCR4829K1ZP", regular, 7.4f, new DeviceRgb(245, 229, 234)).setMarginTop(4f));
            banner.addCell(bannerLeft);

            banner.addCell(new Cell()
                    .add(p("PAY SLIP NO.", bold, 7f, GOLD_LIGHT).setCharacterSpacing(1f).setTextAlignment(TextAlignment.RIGHT))
                    .add(p(slipNo, bold, 14f, WHITE).setTextAlignment(TextAlignment.RIGHT).setMarginTop(2f))
                    .add(p("Period: " + periodLabel, bold, 8.6f, GOLD_LIGHT).setTextAlignment(TextAlignment.RIGHT).setMarginTop(4f))
                    .add(p("Paid: " + paidDateStr, regular, 7.4f, WHITE).setTextAlignment(TextAlignment.RIGHT).setMarginTop(1.5f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(15f)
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
                    .setMarginTop(11f);

            netStrip.addCell(new Cell()
                    .add(p("NET PAYOUT DISBURSED (" + payType + ")", bold, 8.5f, GREEN).setCharacterSpacing(0.8f))
                    .add(p("Credited via " + payMethod + (ref.equals("—") ? "" : "  ·  Ref: " + ref), regular, 8.2f, INK).setMarginTop(2f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(11f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            netStrip.addCell(new Cell()
                    .add(p("Rs. " + fmtMoney(amount), bold, 19f, GREEN).setTextAlignment(TextAlignment.RIGHT))
                    .add(p("STATUS: PAID", bold, 7.2f, GREEN).setTextAlignment(TextAlignment.RIGHT).setCharacterSpacing(1f).setMarginTop(1.5f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(11f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            doc.add(netStrip);

            /* ── RIDER DETAILS & PAYMENT DESTINATION ── */
            Table infoGrid = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .useAllAvailableWidth()
                    .setMarginTop(11f);

            Cell riderCell = new Cell()
                    .setBackgroundColor(CREAM)
                    .setBorder(new SolidBorder(BORDER, 0.9f))
                    .setPadding(10f);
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
                    .setPadding(10f);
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
            doc.add(p("PAYOUT SUMMARY & REFERENCE EARNINGS", bold, 8f, MAROON)
                    .setCharacterSpacing(0.9f)
                    .setMarginTop(13f)
                    .setMarginBottom(5f));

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
            doc.add(p("ATTENDANCE & PERFORMANCE SNAPSHOT (8-HOUR SHIFT)", bold, 8f, MAROON)
                    .setCharacterSpacing(0.9f)
                    .setMarginTop(13f)
                    .setMarginBottom(5f));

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
                        .setMarginTop(11f);
                notesBox.addCell(new Cell()
                        .add(p("ADMIN REMARKS / NOTES", bold, 7f, MAROON_SOFT).setCharacterSpacing(0.8f))
                        .add(p(payout.getNotes().trim(), regular, 8.2f, INK).setMarginTop(2f))
                        .setBorder(Border.NO_BORDER)
                        .setPadding(8f));
                doc.add(notesBox);
            }

            /* ── OFFICIAL RAJBHOG STAMP, SIGNATURE & FOOTER ── */
            PdfFont sigFont = PdfFontFactory.createFont(StandardFonts.TIMES_BOLDITALIC);
            Image stampAndSig = buildStampAndSignatureImage(pdf, bold, regular, sigFont);
            stampAndSig.setHorizontalAlignment(HorizontalAlignment.RIGHT);

            Table sig = new Table(UnitValue.createPercentArray(new float[]{48, 52}))
                    .useAllAvailableWidth()
                    .setMarginTop(12f);
            sig.addCell(new Cell()
                    .add(p("This is a computer-generated salary slip issued by RAJBHOG Store.", regular, 7.2f, MUTED))
                    .add(p("Digitally stamped & signed by RAJBHOG Payroll.", regular, 7.2f, MUTED).setMarginTop(1.5f))
                    .setBorder(Border.NO_BORDER)
                    .setVerticalAlignment(VerticalAlignment.BOTTOM)
                    .setPaddingBottom(4f));
            sig.addCell(new Cell()
                    .add(p("For RAJBHOG Store", bold, 8.4f, MAROON)
                            .setTextAlignment(TextAlignment.RIGHT)
                            .setMarginBottom(2f))
                    .add(stampAndSig)
                    .add(p("Authorized Signatory · Payroll", bold, 7.4f, MUTED)
                            .setTextAlignment(TextAlignment.RIGHT)
                            .setMarginTop(1f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(0));
            doc.add(sig);

            Table foot = new Table(1).useAllAvailableWidth()
                    .setMarginTop(8f)
                    .setBorderTop(new SolidBorder(BORDER, 0.9f));
            foot.addCell(new Cell()
                    .add(p("Thank you for your dedication and timely doorstep deliveries for RAJBHOG families!  |  Support: rajbhogstore@gmail.com  |  +91 98765 43210",
                            regular, 7f, MUTED).setTextAlignment(TextAlignment.CENTER))
                    .setBorder(Border.NO_BORDER)
                    .setPaddingTop(6f));
            doc.add(foot);

            doc.close();
            return baos.toByteArray();
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Failed to generate salary slip PDF: " + e.getMessage());
        }
    }

    /**
     * Draws an authentic tilted circular RAJBHOG rubber stamp and an overlapping
     * ink signature + flourish underline right above "Authorized Signatory · Payroll".
     */
    private Image buildStampAndSignatureImage(PdfDocument pdf, PdfFont bold, PdfFont regular, PdfFont sigFont) {
        float w = 220f;
        float h = 74f;
        PdfFormXObject xObj = new PdfFormXObject(new Rectangle(0, 0, w, h));
        PdfCanvas canvas = new PdfCanvas(xObj, pdf);

        Color stampColor = new DeviceRgb(120, 20, 50); // Royal Maroon rubber-stamp ink
        Color inkBlue = new DeviceRgb(24, 48, 108);    // Classic blue pen signature ink

        /* 1. Tilted Circular Rubber Stamp on the left/center */
        float cx = 78f;
        float cy = 37f;
        double rad = Math.toRadians(-12);
        float cos = (float) Math.cos(rad);
        float sin = (float) Math.sin(rad);

        canvas.saveState();
        PdfExtGState stampAlpha = new PdfExtGState().setFillOpacity(0.82f).setStrokeOpacity(0.82f);
        canvas.setExtGState(stampAlpha);
        canvas.concatMatrix(cos, sin, -sin, cos, cx, cy);

        // Outer thick ring + inner crisp ring
        canvas.setStrokeColor(stampColor);
        canvas.setLineWidth(2.1f);
        canvas.circle(0, 0, 32f).stroke();
        canvas.setLineWidth(0.9f);
        canvas.circle(0, 0, 28.2f).stroke();
        canvas.setLineWidth(0.75f);
        canvas.circle(0, 0, 17.5f).stroke();

        // Top & bottom divider lines inside stamp center
        canvas.setFillColor(stampColor);

        // Inner center text
        canvas.beginText()
                .setFontAndSize(bold, 6.2f)
                .setTextMatrix(1, 0, 0, 1, -15.5f, 3.8f)
                .showText("RAJBHOG")
                .endText();
        canvas.beginText()
                .setFontAndSize(bold, 4.9f)
                .setTextMatrix(1, 0, 0, 1, -12.6f, -2.5f)
                .showText("PAYROLL")
                .endText();
        canvas.beginText()
                .setFontAndSize(regular, 4.1f)
                .setTextMatrix(1, 0, 0, 1, -10.5f, -7.8f)
                .showText("VERIFIED")
                .endText();

        // Outer ring labels (top & bottom)
        canvas.beginText()
                .setFontAndSize(bold, 4.8f)
                .setTextMatrix(1, 0, 0, 1, -19.2f, 20.6f)
                .showText("RAJBHOG STORE")
                .endText();
        canvas.beginText()
                .setFontAndSize(bold, 4.3f)
                .setTextMatrix(1, 0, 0, 1, -17.5f, -24.5f)
                .showText("NOKHA, BIHAR")
                .endText();

        // Tiny side stars
        canvas.beginText()
                .setFontAndSize(bold, 5.5f)
                .setTextMatrix(1, 0, 0, 1, -24.6f, -1.8f)
                .showText("*")
                .endText();
        canvas.beginText()
                .setFontAndSize(bold, 5.5f)
                .setTextMatrix(1, 0, 0, 1, 21.8f, -1.8f)
                .showText("*")
                .endText();

        canvas.restoreState();

        /* 2. Pen Signature overlapping the right side of the stamp */
        canvas.saveState();
        PdfExtGState sigAlpha = new PdfExtGState().setFillOpacity(0.95f).setStrokeOpacity(0.95f);
        canvas.setExtGState(sigAlpha);

        // Calligraphic italicized signature tilted slightly upward like handwriting
        double sigRad = Math.toRadians(6);
        float sc = (float) Math.cos(sigRad);
        float ss = (float) Math.sin(sigRad);
        canvas.setFillColor(inkBlue);
        canvas.beginText()
                .setFontAndSize(sigFont, 21f)
                .setTextMatrix(sc, ss, -ss, sc, 118f, 28f)
                .showText("Rajbhog")
                .endText();

        // Smooth handwritten flourish underline stroke below signature
        canvas.setStrokeColor(inkBlue);
        canvas.setLineWidth(1.3f);
        canvas.moveTo(106f, 25f)
                .curveTo(132f, 21f, 168f, 29f, 210f, 34f)
                .stroke();
        canvas.setLineWidth(0.75f);
        canvas.moveTo(132f, 19.5f)
                .curveTo(156f, 22f, 178f, 25f, 198f, 28f)
                .stroke();

        // Subtle baseline right above "Authorized Signatory · Payroll"
        canvas.setStrokeColor(BORDER);
        canvas.setLineWidth(0.8f);
        canvas.moveTo(96f, 6f)
                .lineTo(219f, 6f)
                .stroke();

        canvas.restoreState();

        Image img = new Image(xObj);
        img.scaleToFit(196f, 66f);
        return img;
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
