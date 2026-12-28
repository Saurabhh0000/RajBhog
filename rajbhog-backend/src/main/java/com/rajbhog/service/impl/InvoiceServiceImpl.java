package com.rajbhog.service.impl;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;

import org.springframework.stereotype.Service;

import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.io.source.ByteArrayOutputStream;
import com.itextpdf.kernel.colors.Color;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.PdfCanvas;
import com.itextpdf.kernel.pdf.extgstate.PdfExtGState;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.DashedBorder;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Image;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.HorizontalAlignment;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.layout.properties.VerticalAlignment;
import com.rajbhog.dto.response.OrderEmailDto;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentMethod;
import com.rajbhog.service.InvoiceService;

@Service
public class InvoiceServiceImpl implements InvoiceService {

    /* ── RAJBHOG Royal Maroon + Antique Gold + Sandalwood Cream ── */
    private static final Color MAROON_950   = new DeviceRgb(27,  4,   12);
    private static final Color MAROON_800   = new DeviceRgb(76,  13,  33);
    private static final Color MAROON_700   = new DeviceRgb(109, 20,  49);
    private static final Color MAROON_SOFT  = new DeviceRgb(250, 237, 241);
    private static final Color GOLD_600     = new DeviceRgb(184, 123, 14);
    private static final Color GOLD_500     = new DeviceRgb(212, 150, 26);
    private static final Color GOLD_300     = new DeviceRgb(253, 230, 138);
    private static final Color GOLD_SOFT    = new DeviceRgb(254, 248, 231);
    private static final Color CREAM        = new DeviceRgb(252, 248, 242);
    private static final Color BORDER_WARM  = new DeviceRgb(234, 223, 206);
    private static final Color WHITE        = new DeviceRgb(255, 255, 255);
    private static final Color INK          = new DeviceRgb(30,  13,  18);
    private static final Color BODY         = new DeviceRgb(74,  58,  63);
    private static final Color MUTED        = new DeviceRgb(118, 98,  103);
    private static final Color GREEN_DARK   = new DeviceRgb(21,  128, 61);
    private static final Color GREEN_LIGHT  = new DeviceRgb(236, 253, 243);
    private static final Color AMBER_DARK   = new DeviceRgb(180, 83,  9);
    private static final Color ROSE_DARK    = new DeviceRgb(190, 18,  60);

    @Override
    public byte[] generateInvoiceFromDto(OrderEmailDto order) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdf = new PdfDocument(writer);
            Document doc = new Document(pdf, PageSize.A4);
            doc.setMargins(0, 36, 12, 36);

            PdfFont regular = PdfFontFactory.createFont(StandardFonts.HELVETICA);
            PdfFont bold = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);
            PdfFont italic = PdfFontFactory.createFont(StandardFonts.HELVETICA_OBLIQUE);

            String invoiceDate = LocalDate.now()
                    .format(DateTimeFormatter.ofPattern("dd MMM yyyy"));

            Image logoImage = loadImage("static/invoice/logo.png");
            Image sealImage = loadImage("static/invoice/seal.png");
            Image signatureImage = loadImage("static/invoice/signature.png");

            String orderNumber = nvl(order.getOrderNumber(), "N/A");
            OrderStatus statusEnum = order.getOrderStatus() != null
                    ? order.getOrderStatus()
                    : OrderStatus.CONFIRMED;
            String orderStatusLabel = statusEnum.name().replace('_', ' ');
            Color orderStatusColor = (statusEnum == OrderStatus.CANCELLED || statusEnum == OrderStatus.RETURN_REJECTED)
                    ? ROSE_DARK
                    : (statusEnum == OrderStatus.DELIVERED || statusEnum == OrderStatus.RETURN_APPROVED)
                            ? GREEN_DARK
                            : MAROON_700;

            String invoiceSubtitle = statusEnum == OrderStatus.DELIVERED
                    ? "FINAL TAX INVOICE"
                    : "ORDER TAX INVOICE";

            /* ── 1. ROYAL MAROON HEADER ── */
            Table header = new Table(UnitValue.createPercentArray(new float[]{60, 40}))
                    .useAllAvailableWidth()
                    .setMarginLeft(-36)
                    .setMarginRight(-36);

            Cell brandHeaderCell = new Cell()
                    .setBackgroundColor(MAROON_950)
                    .setBorder(Border.NO_BORDER)
                    .setPaddingTop(18f)
                    .setPaddingBottom(18f)
                    .setPaddingLeft(40f)
                    .setPaddingRight(14f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE);
            if (logoImage != null) {
                logoImage.scaleToFit(42f, 42f);
                brandHeaderCell.add(logoImage.setMarginBottom(4f));
            }
            brandHeaderCell
                    .add(para("RAJBHOG", bold, 25f, WHITE).setCharacterSpacing(6f))
                    .add(para("Jo bhi khaye, dost ban jaye · Everyday Kirana, Delivered with Care.", italic, 8.2f, GOLD_300).setMarginTop(3f))
                    .add(para("Nokha, Sasaram, Rohtas, Bihar - 802215  |  GSTIN: 10AABCR4829K1ZP", regular, 7.5f, new DeviceRgb(220, 200, 206)).setMarginTop(4f));
            header.addCell(brandHeaderCell);

            header.addCell(new Cell()
                    .add(para(invoiceSubtitle, bold, 11.5f, GOLD_300)
                            .setCharacterSpacing(2f)
                            .setTextAlignment(TextAlignment.RIGHT))
                    .add(para("ORIGINAL FOR RECIPIENT", regular, 7f, new DeviceRgb(210, 190, 196))
                            .setCharacterSpacing(0.8f)
                            .setTextAlignment(TextAlignment.RIGHT)
                            .setMarginTop(3f))
                    .add(para("#" + orderNumber, bold, 11.5f, WHITE)
                            .setTextAlignment(TextAlignment.RIGHT)
                            .setMarginTop(6f))
                    .setBackgroundColor(MAROON_800)
                    .setBorder(Border.NO_BORDER)
                    .setPaddingTop(20f)
                    .setPaddingBottom(20f)
                    .setPaddingRight(40f)
                    .setPaddingLeft(14f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            doc.add(header);

            /* ── Gold divider bar ── */
            Table goldBar = new Table(1).useAllAvailableWidth()
                    .setMarginLeft(-36)
                    .setMarginRight(-36);
            goldBar.addCell(new Cell()
                    .add(para(" ", regular, 1f, WHITE))
                    .setBackgroundColor(GOLD_500)
                    .setBorder(Border.NO_BORDER)
                    .setPadding(0)
                    .setHeight(3.5f));
            doc.add(goldBar);

            /* ── 2. ORDER META STRIP ── */
            Table metaStrip = new Table(UnitValue.createPercentArray(new float[]{36, 32, 32}))
                    .useAllAvailableWidth()
                    .setMarginLeft(-36)
                    .setMarginRight(-36);

            metaStrip.addCell(metaCell("INVOICE / ORDER NO.", "#" + orderNumber, MAROON_700, bold, true, 40f, 10f));
            metaStrip.addCell(metaCell("INVOICE DATE", invoiceDate, INK, bold, true, 12f, 10f));
            metaStrip.addCell(metaCell("ORDER STATUS", orderStatusLabel, orderStatusColor, bold, false, 12f, 40f));

            doc.add(metaStrip);
            doc.add(hLine(BORDER_WARM, 1f));
            doc.add(vSpace(10f));

            /* ── 3. BILL TO + PAYMENT DETAILS ── */
            String custName = nvl(order.getCustomerName(), "Customer");
            String email = nvl(order.getCustomerEmail(), "N/A");
            String address = nvl(order.getAddress(), "N/A");
            String txnId = nvl(order.getTransactionId(), "N/A");
            String payMethod = formatPaymentMethod(order.getPaymentMethod());
            String payStatus = resolvePaymentStatus(order);
            Color payStatusColor = "PAID".equalsIgnoreCase(payStatus) ? GREEN_DARK : AMBER_DARK;

            Table infoRow = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .useAllAvailableWidth();

            infoRow.addCell(new Cell()
                    .add(para("BILL TO / SHIPPING ADDRESS", bold, 7f, MUTED).setCharacterSpacing(1.2f))
                    .add(para(custName, bold, 11f, INK).setMarginTop(4f))
                    .add(para(email, regular, 8.5f, BODY).setMarginTop(2f))
                    .add(para(address, regular, 8.5f, BODY).setMultipliedLeading(1.45f).setMarginTop(4f))
                    .setBackgroundColor(CREAM)
                    .setBorder(new SolidBorder(BORDER_WARM, 1f))
                    .setPadding(11f)
                    .setMarginRight(6f)
                    .setVerticalAlignment(VerticalAlignment.TOP));

            infoRow.addCell(new Cell()
                    .add(para("PAYMENT DETAILS", bold, 7f, MUTED).setCharacterSpacing(1.2f))
                    .add(para(payMethod, bold, 10.5f, INK).setMarginTop(4f))
                    .add(vSpacePara(4f))
                    .add(para("PAYMENT STATUS", bold, 6.8f, MUTED).setCharacterSpacing(0.9f))
                    .add(para(payStatus, bold, 9.5f, payStatusColor).setMarginTop(1f))
                    .add(vSpacePara(4f))
                    .add(para("TRANSACTION ID", bold, 6.8f, MUTED).setCharacterSpacing(0.9f))
                    .add(para(txnId, bold, 8.5f, MAROON_700).setMarginTop(1f))
                    .setBackgroundColor(WHITE)
                    .setBorder(new SolidBorder(BORDER_WARM, 1f))
                    .setPadding(11f)
                    .setMarginLeft(6f)
                    .setVerticalAlignment(VerticalAlignment.TOP));

            doc.add(infoRow);
            doc.add(vSpace(12f));

            /* ── 4. ITEMS TABLE (Accurate Unit Price + Line Amount) ── */
            doc.add(para("ITEMS ORDERED", bold, 7.5f, MAROON_700)
                    .setCharacterSpacing(1.6f)
                    .setMarginBottom(5f));

            Table items = new Table(UnitValue.createPercentArray(new float[]{44, 15, 9, 16, 16}))
                    .useAllAvailableWidth();

            String[] colLabels = {"PRODUCT NAME", "PACK SIZE", "QTY", "UNIT PRICE", "AMOUNT"};
            TextAlignment[] aligns = {
                    TextAlignment.LEFT,
                    TextAlignment.CENTER,
                    TextAlignment.CENTER,
                    TextAlignment.RIGHT,
                    TextAlignment.RIGHT
            };

            for (int c = 0; c < colLabels.length; c++) {
                items.addHeaderCell(new Cell()
                        .add(para(colLabels[c], bold, 7.8f, GOLD_300)
                                .setCharacterSpacing(0.6f)
                                .setTextAlignment(aligns[c]))
                        .setBackgroundColor(MAROON_800)
                        .setBorderTop(Border.NO_BORDER)
                        .setBorderLeft(Border.NO_BORDER)
                        .setBorderRight(Border.NO_BORDER)
                        .setBorderBottom(new SolidBorder(GOLD_500, 2f))
                        .setPaddingTop(8f)
                        .setPaddingBottom(8f)
                        .setPaddingLeft(c == 0 ? 12f : 7f)
                        .setPaddingRight(c == colLabels.length - 1 ? 12f : 7f));
            }

            List<OrderEmailDto.Item> itemList = order.getItems() != null
                    ? order.getItems()
                    : Collections.emptyList();

            int rowNum = 0;
            for (OrderEmailDto.Item item : itemList) {
                Color rowBg = (rowNum % 2 == 0) ? WHITE : CREAM;
                SolidBorder rb = new SolidBorder(BORDER_WARM, 0.5f);

                int qty = Math.max(item.getQuantity(), 1);
                BigDecimal lineTotal = safeAmount(item.getPrice());
                BigDecimal unitPrice = lineTotal.divide(BigDecimal.valueOf(qty), 2, RoundingMode.HALF_UP);

                items.addCell(rowCell(nvl(item.getName(), "-"), bold, 9.2f, INK, rowBg, rb, TextAlignment.LEFT, 12f, 7f));
                items.addCell(rowCell(nvl(item.getUnit(), "-"), regular, 8.7f, BODY, rowBg, rb, TextAlignment.CENTER, 7f, 7f));
                items.addCell(rowCell(String.valueOf(item.getQuantity()), bold, 9.2f, INK, rowBg, rb, TextAlignment.CENTER, 7f, 7f));
                items.addCell(rowCell("Rs. " + fmtMoney(unitPrice), regular, 8.7f, BODY, rowBg, rb, TextAlignment.RIGHT, 7f, 7f));
                items.addCell(rowCell("Rs. " + fmtMoney(lineTotal), bold, 9.2f, MAROON_800, rowBg, rb, TextAlignment.RIGHT, 7f, 12f));
                rowNum++;
            }

            if (itemList.isEmpty()) {
                items.addCell(new Cell(1, 5)
                        .add(para("No items recorded for this order.", italic, 8.5f, MUTED)
                                .setTextAlignment(TextAlignment.CENTER))
                        .setPadding(12f)
                        .setBorderBottom(new SolidBorder(BORDER_WARM, 0.5f)));
            }

            doc.add(items);
            doc.add(vSpace(11f));

            /* ── 5. TRUST NOTE + BILL SUMMARY ── */
            BigDecimal subtotal = safeAmount(order.getSubtotal());
            BigDecimal delivery = safeAmount(order.getDelivery());
            BigDecimal discount = safeAmount(order.getDiscount());
            BigDecimal total = safeAmount(order.getTotal());

            Table summaryRow = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .useAllAvailableWidth();

            summaryRow.addCell(new Cell()
                    .add(para("Thank You for Shopping with RAJBHOG", bold, 9.8f, MAROON_700).setMarginBottom(5f))
                    .add(para(
                            "Every item in your order is sourced carefully, quality-checked, and packed fresh from our Nokha store to your kitchen.",
                            italic, 8.2f, BODY).setMultipliedLeading(1.45f).setMarginBottom(9f))
                    .add(buildTrustRow(bold, regular))
                    .setBackgroundColor(MAROON_SOFT)
                    .setBorder(new SolidBorder(new DeviceRgb(236, 198, 209), 1f))
                    .setPadding(11f)
                    .setMarginRight(8f)
                    .setVerticalAlignment(VerticalAlignment.TOP));

            Table billSummary = new Table(UnitValue.createPercentArray(new float[]{56, 44}))
                    .useAllAvailableWidth();

            billSummaryRow(billSummary, bold, regular, "Subtotal",
                    "Rs. " + fmtMoney(subtotal), BODY, INK, WHITE, false);
            billSummaryRow(billSummary, bold, regular, "Delivery Charges",
                    delivery.compareTo(BigDecimal.ZERO) == 0 ? "FREE" : "Rs. " + fmtMoney(delivery),
                    BODY, delivery.compareTo(BigDecimal.ZERO) == 0 ? GREEN_DARK : INK, CREAM, false);
            billSummaryRow(billSummary, bold, regular, "Discount Applied",
                    "- Rs. " + fmtMoney(discount), GREEN_DARK, GREEN_DARK, GREEN_LIGHT, false);

            billSummary.addCell(dashedDividerCell());
            billSummary.addCell(dashedDividerCell());

            billSummaryRow(billSummary, bold, regular,
                    statusEnum == OrderStatus.DELIVERED ? "TOTAL PAID" : "TOTAL PAYABLE",
                    "Rs. " + fmtMoney(total), MAROON_800, MAROON_800, GOLD_SOFT, true);

            summaryRow.addCell(new Cell()
                    .add(billSummary)
                    .setBorder(new SolidBorder(BORDER_WARM, 1f))
                    .setPadding(0)
                    .setMarginLeft(8f));

            doc.add(summaryRow);
            doc.add(vSpace(10f));

            /* ── 6. SEAL & AUTHORISED SIGNATORY ── */
            Table sealSigRow = new Table(UnitValue.createPercentArray(new float[]{34, 33, 33}))
                    .useAllAvailableWidth();

            sealSigRow.addCell(new Cell()
                    .add(para("Computer-Generated Tax Invoice", bold, 7.5f, INK))
                    .add(para("Valid without physical signature.", regular, 7f, MUTED).setMarginTop(2f))
                    .add(para("All amounts shown in INR (Rs.), inclusive of applicable taxes.", regular, 6.8f, MUTED).setMarginTop(2f))
                    .setBorder(Border.NO_BORDER)
                    .setVerticalAlignment(VerticalAlignment.BOTTOM));

            Cell sealCell = new Cell()
                    .setBorder(Border.NO_BORDER)
                    .setHorizontalAlignment(HorizontalAlignment.CENTER)
                    .setTextAlignment(TextAlignment.CENTER)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE);
            if (sealImage != null) {
                sealImage.scaleToFit(58, 58).setHorizontalAlignment(HorizontalAlignment.CENTER);
                sealCell.add(sealImage);
            } else {
                sealCell.add(para("RAJBHOG OFFICIAL SEAL", italic, 7.5f, MUTED).setTextAlignment(TextAlignment.CENTER));
            }
            sealSigRow.addCell(sealCell);

            Cell sigCell = new Cell()
                    .setBorder(Border.NO_BORDER)
                    .setVerticalAlignment(VerticalAlignment.BOTTOM)
                    .setTextAlignment(TextAlignment.RIGHT);
            if (signatureImage != null) {
                signatureImage.scaleToFit(112, 44).setHorizontalAlignment(HorizontalAlignment.RIGHT);
                sigCell.add(signatureImage);
            }
            sigCell.add(para("Authorised Signatory · RAJBHOG", regular, 7f, MUTED)
                    .setTextAlignment(TextAlignment.RIGHT)
                    .setMarginTop(2f));
            sealSigRow.addCell(sigCell);

            doc.add(sealSigRow);
            doc.add(vSpace(10f));

            /* ── 7. TRUST STRIP ── */
            Table trustStrip = new Table(UnitValue.createPercentArray(new float[]{33.33f, 33.34f, 33.33f}))
                    .useAllAvailableWidth();
            trustStrip.addCell(trustCell(bold, regular, "100% Pure", "Sourced directly from trusted suppliers.", CREAM, BORDER_WARM));
            trustStrip.addCell(trustCell(bold, regular, "Quality Verified", "Checked and packed fresh before dispatch.", WHITE, BORDER_WARM));
            trustStrip.addCell(trustCell(bold, regular, "Fair Pricing", "Honest neighbourhood kirana pricing.", CREAM, BORDER_WARM));
            doc.add(trustStrip);

            doc.add(vSpace(8f));

            /* ── 8. FOOTER BAR ── */
            Table footer = new Table(UnitValue.createPercentArray(new float[]{52, 48}))
                    .useAllAvailableWidth()
                    .setMarginLeft(-36)
                    .setMarginRight(-36);

            footer.addCell(new Cell()
                    .add(para("RAJBHOG", bold, 14f, WHITE).setCharacterSpacing(4f))
                    .add(para("Jo bhi khaye, dost ban jaye", italic, 7.8f, GOLD_300).setMarginTop(2f))
                    .add(para("rajbhogstore@gmail.com  |  +91 98765 43210", regular, 7.2f, new DeviceRgb(210, 190, 196)).setMarginTop(4f))
                    .setBackgroundColor(MAROON_950)
                    .setBorder(Border.NO_BORDER)
                    .setPadding(11f)
                    .setPaddingLeft(40f));

            footer.addCell(new Cell()
                    .add(para("Nokha, Sasaram, Rohtas, Bihar - 802215", regular, 7.2f, GOLD_300).setTextAlignment(TextAlignment.RIGHT))
                    .add(para("Open daily · 7:00 AM - 9:30 PM", regular, 7f, new DeviceRgb(210, 190, 196)).setTextAlignment(TextAlignment.RIGHT).setMarginTop(2f))
                    .add(para("For support or returns, quote Order #" + orderNumber, regular, 6.9f, new DeviceRgb(190, 168, 174)).setTextAlignment(TextAlignment.RIGHT).setMarginTop(3f))
                    .setBackgroundColor(MAROON_950)
                    .setBorder(Border.NO_BORDER)
                    .setPadding(11f)
                    .setPaddingRight(40f));

            doc.add(footer);

            if ("PAID".equalsIgnoreCase(payStatus)) {
                PdfCanvas canvas = new PdfCanvas(pdf.getFirstPage());
                canvas.saveState();
                PdfExtGState gs = new PdfExtGState().setFillOpacity(0.14f);
                canvas.setExtGState(gs);
                doc.showTextAligned(
                        new Paragraph("RAJBHOG · PAID")
                                .setFont(bold)
                                .setFontSize(48f)
                                .setFontColor(GREEN_DARK),
                        298f,
                        410f,
                        1,
                        TextAlignment.CENTER,
                        VerticalAlignment.MIDDLE,
                        (float) Math.toRadians(32)
                );
                canvas.restoreState();
            }

            doc.close();
            return baos.toByteArray();
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Invoice generation failed: " + e.getMessage());
        }
    }

    private Cell metaCell(String label, String value, Color valueColor, PdfFont bold,
                          boolean rightBorder, float padLeft, float padRight) {
        Cell cell = new Cell()
                .add(para(label, bold, 6.8f, MUTED).setCharacterSpacing(1.1f))
                .add(para(value, bold, 10.2f, valueColor).setMarginTop(2.5f))
                .setBackgroundColor(CREAM)
                .setBorder(Border.NO_BORDER)
                .setPaddingTop(9f)
                .setPaddingBottom(9f)
                .setPaddingLeft(padLeft)
                .setPaddingRight(padRight);
        if (rightBorder) {
            cell.setBorderRight(new SolidBorder(BORDER_WARM, 1f));
        }
        return cell;
    }

    private Image loadImage(String classpathPath) {
        try (InputStream is = getClass().getClassLoader().getResourceAsStream(classpathPath)) {
            if (is == null) return null;
            return new Image(ImageDataFactory.create(is.readAllBytes()));
        } catch (Exception e) {
            return null;
        }
    }

    private Paragraph para(String text, PdfFont font, float size, Color color) {
        return new Paragraph(text)
                .setFont(font)
                .setFontSize(size)
                .setFontColor(color)
                .setMarginTop(0)
                .setMarginBottom(0);
    }

    private String nvl(String value, String fallback) {
        return (value != null && !value.isBlank()) ? value : fallback;
    }

    private BigDecimal safeAmount(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }

    private String fmtMoney(BigDecimal value) {
        return safeAmount(value).setScale(2, RoundingMode.HALF_UP).toPlainString();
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

    private String resolvePaymentStatus(OrderEmailDto order) {
        if (order.getPaymentStatus() != null) {
            return order.getPaymentStatus().name();
        }
        if (order.getPaymentMethod() != null && order.getPaymentMethod() != PaymentMethod.COD) {
            return "PAID";
        }
        return "PENDING";
    }

    private Paragraph vSpacePara(float height) {
        return new Paragraph(" ").setFontSize(1).setFixedLeading(height)
                .setMarginTop(0).setMarginBottom(0);
    }

    private Table vSpace(float heightPt) {
        Table t = new Table(1).useAllAvailableWidth();
        t.addCell(new Cell()
                .add(new Paragraph(" ").setFontSize(1).setFixedLeading(heightPt))
                .setBorder(Border.NO_BORDER)
                .setPadding(0));
        return t;
    }

    private Table hLine(Color color, float weight) {
        Table t = new Table(1).useAllAvailableWidth()
                .setMarginLeft(-36)
                .setMarginRight(-36);
        t.addCell(new Cell()
                .add(new Paragraph(" ").setFontSize(1).setFixedLeading(0))
                .setBorder(Border.NO_BORDER)
                .setBorderBottom(new SolidBorder(color, weight))
                .setPadding(0));
        return t;
    }

    private Cell rowCell(String text, PdfFont font, float size, Color color,
                         Color bg, SolidBorder borderBottom,
                         TextAlignment align, float paddingLeft, float paddingRight) {
        return new Cell()
                .add(para(text, font, size, color).setTextAlignment(align))
                .setBackgroundColor(bg)
                .setBorderTop(Border.NO_BORDER)
                .setBorderLeft(Border.NO_BORDER)
                .setBorderRight(Border.NO_BORDER)
                .setBorderBottom(borderBottom)
                .setPaddingTop(7.5f)
                .setPaddingBottom(7.5f)
                .setPaddingLeft(paddingLeft)
                .setPaddingRight(paddingRight)
                .setTextAlignment(align);
    }

    private void billSummaryRow(Table table, PdfFont bold, PdfFont regular,
                                String label, String value,
                                Color labelColor, Color valueColor,
                                Color bgColor, boolean isTotal) {
        float ls = isTotal ? 10f : 9f;
        float vs = isTotal ? 11.5f : 9.5f;
        Border b = new SolidBorder(BORDER_WARM, isTotal ? 1f : 0.5f);

        table.addCell(new Cell()
                .add(para(label, isTotal ? bold : regular, ls, labelColor))
                .setBackgroundColor(bgColor)
                .setBorderTop(Border.NO_BORDER)
                .setBorderLeft(Border.NO_BORDER)
                .setBorderRight(Border.NO_BORDER)
                .setBorderBottom(b)
                .setPaddingTop(isTotal ? 10f : 7f)
                .setPaddingBottom(isTotal ? 10f : 7f)
                .setPaddingLeft(12f));

        table.addCell(new Cell()
                .add(para(value, bold, vs, valueColor).setTextAlignment(TextAlignment.RIGHT))
                .setBackgroundColor(bgColor)
                .setBorderTop(Border.NO_BORDER)
                .setBorderLeft(Border.NO_BORDER)
                .setBorderRight(Border.NO_BORDER)
                .setBorderBottom(b)
                .setPaddingTop(isTotal ? 10f : 7f)
                .setPaddingBottom(isTotal ? 10f : 7f)
                .setPaddingRight(12f)
                .setTextAlignment(TextAlignment.RIGHT));
    }

    private Cell dashedDividerCell() {
        return new Cell()
                .add(new Paragraph(" ").setFontSize(1).setFixedLeading(0))
                .setBorder(Border.NO_BORDER)
                .setBorderBottom(new DashedBorder(GOLD_600, 0.8f))
                .setPaddingTop(2f)
                .setPaddingBottom(2f)
                .setBackgroundColor(WHITE);
    }

    private Cell trustCell(PdfFont bold, PdfFont regular, String title, String desc,
                           Color bg, Color borderColor) {
        return new Cell()
                .add(para(title, bold, 8.8f, MAROON_700).setMarginBottom(2f))
                .add(para(desc, regular, 7.6f, BODY).setMultipliedLeading(1.35f))
                .setBackgroundColor(bg)
                .setBorder(new SolidBorder(borderColor, 0.8f))
                .setPadding(9f);
    }

    private Table buildTrustRow(PdfFont bold, PdfFont regular) {
        Table t = new Table(UnitValue.createPercentArray(new float[]{33.33f, 33.34f, 33.33f}))
                .useAllAvailableWidth();
        String[][] badges = {{"100%", "Pure"}, {"Quality", "Checked"}, {"Fair", "Pricing"}};
        for (int i = 0; i < badges.length; i++) {
            Cell bc = new Cell()
                    .add(para(badges[i][0], bold, 9.5f, MAROON_700).setTextAlignment(TextAlignment.CENTER))
                    .add(para(badges[i][1], regular, 6.8f, MUTED).setCharacterSpacing(0.4f).setTextAlignment(TextAlignment.CENTER))
                    .setBackgroundColor(WHITE)
                    .setBorder(new SolidBorder(new DeviceRgb(236, 198, 209), 0.8f))
                    .setPaddingTop(5f)
                    .setPaddingBottom(5f)
                    .setTextAlignment(TextAlignment.CENTER);
            if (i < badges.length - 1) bc.setMarginRight(4f);
            t.addCell(bc);
        }
        return t;
    }
}
