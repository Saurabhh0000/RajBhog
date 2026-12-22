package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.itextpdf.barcodes.Barcode128;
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
import com.rajbhog.dto.response.AdminOrderResponse;
import com.rajbhog.dto.response.OrderItemResponse;
import com.rajbhog.enums.PaymentMethod;
import com.rajbhog.enums.PaymentStatus;
import com.rajbhog.service.PackingReceiptService;

/**
 * Thermal A6 (100 x 150 mm / 4 x 6 in) Packing Slip & Shipping Receipt PDF.
 * Designed strictly high-contrast monochrome (black on white) so it prints
 * sharply on direct thermal stickers AND scales cleanly onto A4 paper to cut
 * and paste directly onto the packed grocery parcel.
 */
@Service
public class PackingReceiptServiceImpl implements PackingReceiptService {

    // 100mm x 150mm (4" x 6") thermal shipping label canvas in points (1mm = 2.83465pt)
    private static final PageSize LABEL_A6 = new PageSize(283.46f, 425.20f);
    private static final Color BLACK = new DeviceRgb(0, 0, 0);
    private static final Color WHITE = new DeviceRgb(255, 255, 255);
    private static final Color DARK_TEXT = new DeviceRgb(28, 28, 28);
    private static final Pattern PIN_PATTERN = Pattern.compile("\\b(\\d{6})\\b");

    @Override
    public byte[] generateReceiptPdf(AdminOrderResponse order) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdf = new PdfDocument(writer);
            Document doc = new Document(pdf, LABEL_A6);
            doc.setMargins(10, 10, 8, 10);

            PdfFont regular = PdfFontFactory.createFont(StandardFonts.HELVETICA);
            PdfFont bold = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);

            String orderNo = nvl(order.getOrderNumber(), "N/A");
            String createdStr = order.getCreatedAt() != null
                    ? order.getCreatedAt().format(DateTimeFormatter.ofPattern("dd MMM yy, hh:mm a"))
                    : "-";
            boolean isCod = order.getPaymentMethod() == PaymentMethod.COD
                    && order.getPaymentStatus() != PaymentStatus.PAID;
            String pincode = extractPincode(order.getDeliveryAddress());

            // Outer sharp thermal border
            Table frame = new Table(1).useAllAvailableWidth()
                    .setBorder(new SolidBorder(BLACK, 1.5f));

            /* ── ZONE 1: STORE HEADER + ORDER META ── */
            Table head = new Table(UnitValue.createPercentArray(new float[]{54, 46}))
                    .useAllAvailableWidth();
            head.addCell(new Cell()
                    .add(para("RAJBHOG", bold, 14f, BLACK).setCharacterSpacing(2f))
                    .add(para("PACKING SLIP / RECEIPT", bold, 6f, DARK_TEXT).setCharacterSpacing(0.8f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(6f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));
            head.addCell(new Cell()
                    .add(para("ORDER #" + orderNo, bold, 7.2f, BLACK).setTextAlignment(TextAlignment.RIGHT))
                    .add(para(createdStr, regular, 6.2f, DARK_TEXT).setTextAlignment(TextAlignment.RIGHT).setMarginTop(1f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(6f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            frame.addCell(new Cell()
                    .add(head)
                    .setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 1.4f))
                    .setPadding(0));

            /* ── ZONE 2: HIGH-CONTRAST PAYMENT BANNER (COD vs PREPAID) ── */
            String payMethodLabel = order.getPaymentMethod() != null
                    ? order.getPaymentMethod().name().replace('_', ' ')
                    : "COD";
            if (isCod) {
                frame.addCell(new Cell()
                        .add(para("CASH ON DELIVERY (COD)", bold, 8f, WHITE)
                                .setCharacterSpacing(1.2f)
                                .setTextAlignment(TextAlignment.CENTER))
                        .add(para("COLLECT: Rs. " + fmtMoney(order.getFinalAmount()), bold, 13.5f, WHITE)
                                .setTextAlignment(TextAlignment.CENTER)
                                .setMarginTop(1f))
                        .setBackgroundColor(BLACK)
                        .setBorder(Border.NO_BORDER)
                        .setBorderBottom(new SolidBorder(BLACK, 1.2f))
                        .setPaddingTop(5f)
                        .setPaddingBottom(6f));
            } else {
                String statusTxt = order.getPaymentStatus() != null
                        ? order.getPaymentStatus().name()
                        : "PAID";
                frame.addCell(new Cell()
                        .add(para("PREPAID · " + payMethodLabel + " (" + statusTxt + ")", bold, 8.2f, BLACK)
                                .setCharacterSpacing(0.8f)
                                .setTextAlignment(TextAlignment.CENTER))
                        .add(para("DO NOT COLLECT CASH  |  Total: Rs. " + fmtMoney(order.getFinalAmount()), bold, 7.2f, DARK_TEXT)
                                .setTextAlignment(TextAlignment.CENTER)
                                .setMarginTop(1.5f))
                        .setBackgroundColor(WHITE)
                        .setBorder(Border.NO_BORDER)
                        .setBorderBottom(new SolidBorder(BLACK, 1.2f))
                        .setPaddingTop(5f)
                        .setPaddingBottom(5f));
            }

            /* ── ZONE 3: SHIP TO + GIANT PINCODE ROUTING ── */
            Table shipRow = new Table(UnitValue.createPercentArray(new float[]{68, 32}))
                    .useAllAvailableWidth();
            String custName = nvl(order.getCustomerName(), "Customer");
            String custPhone = nvl(order.getCustomerPhone(), "Not provided");
            String custEmail = nvl(order.getCustomerEmail(), "-");
            String addr = truncate(nvl(order.getDeliveryAddress(), "Address on file"), 155);

            shipRow.addCell(new Cell()
                    .add(para("DELIVER TO:", bold, 6.2f, DARK_TEXT).setCharacterSpacing(0.9f))
                    .add(para(custName, bold, 9.5f, BLACK).setMarginTop(1.5f))
                    .add(para("PH: " + custPhone, bold, 8.2f, BLACK).setMarginTop(1.5f))
                    .add(para(addr, regular, 7.2f, DARK_TEXT).setMultipliedLeading(1.2f).setMarginTop(2f))
                    .add(para(custEmail, regular, 6f, DARK_TEXT).setMarginTop(1.5f))
                    .setBorder(Border.NO_BORDER)
                    .setBorderRight(new SolidBorder(BLACK, 1f))
                    .setPadding(6f)
                    .setVerticalAlignment(VerticalAlignment.TOP));

            shipRow.addCell(new Cell()
                    .add(para("PIN CODE", bold, 6f, DARK_TEXT).setCharacterSpacing(0.8f).setTextAlignment(TextAlignment.CENTER))
                    .add(para(pincode, bold, 16f, BLACK).setTextAlignment(TextAlignment.CENTER).setMarginTop(2f))
                    .add(para("ITEMS: " + totalQty(order.getItems()), bold, 7.2f, BLACK).setTextAlignment(TextAlignment.CENTER).setMarginTop(6f))
                    .add(para("CHECK PACK", regular, 5.8f, DARK_TEXT).setTextAlignment(TextAlignment.CENTER).setMarginTop(1f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(5f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            frame.addCell(new Cell()
                    .add(shipRow)
                    .setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 1.2f))
                    .setPadding(0));

            /* ── ZONE 4: PACKING CHECKLIST / ITEM MANIFEST ── */
            List<OrderItemResponse> itemList = order.getItems() != null
                    ? order.getItems()
                    : Collections.emptyList();

            Table manifest = new Table(UnitValue.createPercentArray(new float[]{9, 51, 15, 9, 16}))
                    .useAllAvailableWidth();
            String[] hdrs = {"CHK", "ITEM", "PACK", "QTY", "AMT"};
            TextAlignment[] aligns = {
                    TextAlignment.CENTER,
                    TextAlignment.LEFT,
                    TextAlignment.CENTER,
                    TextAlignment.CENTER,
                    TextAlignment.RIGHT
            };
            for (int c = 0; c < hdrs.length; c++) {
                manifest.addHeaderCell(new Cell()
                        .add(para(hdrs[c], bold, 6f, BLACK).setTextAlignment(aligns[c]))
                        .setBorder(Border.NO_BORDER)
                        .setBorderBottom(new SolidBorder(BLACK, 0.9f))
                        .setPadding(3f));
            }

            int maxRows = Math.min(itemList.size(), 10);
            for (int i = 0; i < maxRows; i++) {
                OrderItemResponse it = itemList.get(i);
                Border rb = new DashedBorder(BLACK, 0.4f);
                manifest.addCell(checkCell(regular, rb));
                manifest.addCell(itemCell(truncate(nvl(it.getProductName(), "-"), 30), bold, 6.7f, rb, TextAlignment.LEFT));
                manifest.addCell(itemCell(nvl(it.getUnit(), "-"), regular, 6.3f, rb, TextAlignment.CENTER));
                manifest.addCell(itemCell(String.valueOf(it.getQuantity()), bold, 7f, rb, TextAlignment.CENTER));
                manifest.addCell(itemCell(fmtMoney(it.getTotalPrice()), regular, 6.5f, rb, TextAlignment.RIGHT));
            }

            if (itemList.size() > maxRows) {
                manifest.addCell(new Cell(1, 5)
                        .add(para("+ " + (itemList.size() - maxRows) + " more item(s) — see full invoice PDF", bold, 6.3f, DARK_TEXT)
                                .setTextAlignment(TextAlignment.CENTER))
                        .setBorder(Border.NO_BORDER)
                        .setPadding(3f));
            }

            frame.addCell(new Cell()
                    .add(manifest)
                    .setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 1f))
                    .setPadding(3f));

            /* ── TOTALS STRIP ── */
            Table totals = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .useAllAvailableWidth();
            BigDecimal discount = safe(order.getDiscount());
            BigDecimal delivery = safe(order.getDeliveryCharge());
            totals.addCell(new Cell()
                    .add(para("Sub: Rs." + fmtMoney(order.getTotalAmount())
                            + "  |  Del: " + (delivery.compareTo(BigDecimal.ZERO) == 0 ? "FREE" : "Rs." + fmtMoney(delivery)),
                            regular, 6.1f, DARK_TEXT))
                    .add(discount.compareTo(BigDecimal.ZERO) > 0
                            ? para("Discount: -Rs." + fmtMoney(discount), bold, 6.1f, BLACK).setMarginTop(1f)
                            : para("HANDLE WITH CARE · KEEP DRY", bold, 5.8f, DARK_TEXT).setMarginTop(1f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(4.5f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));
            totals.addCell(new Cell()
                    .add(para("TOTAL: Rs. " + fmtMoney(order.getFinalAmount()), bold, 9.2f, BLACK)
                            .setTextAlignment(TextAlignment.RIGHT))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(4.5f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            frame.addCell(new Cell()
                    .add(totals)
                    .setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 1.2f))
                    .setPadding(0));

            /* ── ZONE 5: SCANNABLE CODE-128 BARCODE + RETURN ADDRESS ── */
            Barcode128 barcode = new Barcode128(pdf);
            barcode.setCode(orderNo);
            barcode.setCodeType(Barcode128.CODE128);
            barcode.setBarHeight(28f);
            barcode.setFont(regular);
            barcode.setSize(7f);
            barcode.setBaseline(8f);
            Image barcodeImg = new Image(barcode.createFormXObject(BLACK, BLACK, pdf));
            barcodeImg.scaleToFit(195f, 40f);
            barcodeImg.setHorizontalAlignment(HorizontalAlignment.CENTER);

            frame.addCell(new Cell()
                    .add(barcodeImg)
                    .add(para("FROM: RAJBHOG, Nokha, Sasaram, Rohtas, Bihar - 802215  |  PH: +91 98765 43210", regular, 5.5f, DARK_TEXT)
                            .setTextAlignment(TextAlignment.CENTER)
                            .setMarginTop(3f))
                    .add(para("Thank you for shopping local! Same-day return on damaged items.", regular, 5.5f, DARK_TEXT)
                            .setTextAlignment(TextAlignment.CENTER)
                            .setMarginTop(1f))
                    .setBorder(Border.NO_BORDER)
                    .setPaddingTop(5f)
                    .setPaddingBottom(5f)
                    .setPaddingLeft(8f)
                    .setPaddingRight(8f));

            doc.add(frame);
            doc.close();
            return baos.toByteArray();
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Receipt generation failed: " + e.getMessage());
        }
    }

    private Cell checkCell(PdfFont regular, Border bottom) {
        return new Cell()
                .add(para("[  ]", regular, 6.2f, BLACK).setTextAlignment(TextAlignment.CENTER))
                .setBorder(Border.NO_BORDER)
                .setBorderBottom(bottom)
                .setPadding(3f)
                .setVerticalAlignment(VerticalAlignment.MIDDLE);
    }

    private Cell itemCell(String txt, PdfFont font, float size, Border bottom, TextAlignment align) {
        return new Cell()
                .add(para(txt, font, size, BLACK).setTextAlignment(align))
                .setBorder(Border.NO_BORDER)
                .setBorderBottom(bottom)
                .setPadding(3f)
                .setVerticalAlignment(VerticalAlignment.MIDDLE);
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

    private BigDecimal safe(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }

    private String fmtMoney(BigDecimal v) {
        return safe(v).setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private String extractPincode(String address) {
        if (address == null) return "802215";
        Matcher m = PIN_PATTERN.matcher(address);
        String found = null;
        while (m.find()) {
            found = m.group(1);
        }
        return found != null ? found : "------";
    }

    private int totalQty(List<OrderItemResponse> items) {
        if (items == null) return 0;
        return items.stream().mapToInt(OrderItemResponse::getQuantity).sum();
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() > max ? s.substring(0, max - 1) + "." : s;
    }
}
