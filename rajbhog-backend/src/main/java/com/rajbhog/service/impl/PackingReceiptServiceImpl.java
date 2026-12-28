package com.rajbhog.service.impl;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.itextpdf.barcodes.Barcode128;
import com.itextpdf.barcodes.BarcodeQRCode;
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
 * Tata CLiQ-inspired Retail/Tax Invoice & Shipping Label PDF (A4 ready).
 * Includes RAJBHOG logo & tagline, GSTIN, PAN, Prepaid/COD strip,
 * Deliver To / Return To boxes, Code-128 barcode, itemized GST breakdown,
 * QR verification code, and PAID stamp when settled.
 */
@Service
public class PackingReceiptServiceImpl implements PackingReceiptService {

    private static final Color BLACK = new DeviceRgb(18, 18, 18);
    private static final Color WHITE = new DeviceRgb(255, 255, 255);
    private static final Color MUTED = new DeviceRgb(75, 75, 75);
    private static final Color LIGHT_BG = new DeviceRgb(248, 246, 242);
    private static final Color MAROON = new DeviceRgb(109, 20, 49);
    private static final Color GREEN = new DeviceRgb(21, 128, 61);
    private static final Color GREEN_BG = new DeviceRgb(236, 253, 243);
    private static final Pattern PIN_PATTERN = Pattern.compile("\\b(\\d{6})\\b");

    private static final String STORE_GSTIN = "10AABCR4829K1ZP";
    private static final String STORE_PAN = "AABCR4829K";
    private static final String STORE_ADDRESS =
            "RAJBHOG STORE, Main Road, Nokha, Sasaram, Rohtas, Bihar - 802215, India";

    @Override
    public byte[] generateReceiptPdf(AdminOrderResponse order) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdf = new PdfDocument(writer);
            Document doc = new Document(pdf, PageSize.A4);
            doc.setMargins(18, 20, 16, 20);

            PdfFont regular = PdfFontFactory.createFont(StandardFonts.HELVETICA);
            PdfFont bold = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);
            PdfFont italic = PdfFontFactory.createFont(StandardFonts.HELVETICA_OBLIQUE);

            Image logoImg = loadLogoImage();

            String orderNo = nvl(order.getOrderNumber(), "N/A");
            String createdStr = order.getCreatedAt() != null
                    ? order.getCreatedAt().format(DateTimeFormatter.ofPattern("dd/MM/yy HH:mm:ss"))
                    : "-";
            String dateLong = order.getCreatedAt() != null
                    ? order.getCreatedAt().format(DateTimeFormatter.ofPattern("dd MMMM yyyy"))
                    : "-";
            boolean isPaid = order.getPaymentStatus() == PaymentStatus.PAID;
            boolean isCod = order.getPaymentMethod() == PaymentMethod.COD && !isPaid;
            String pincode = extractPincode(order.getDeliveryAddress());
            String payMethodLabel = order.getPaymentMethod() != null
                    ? order.getPaymentMethod().name().replace('_', ' ')
                    : "COD";

            Table outer = new Table(1).useAllAvailableWidth()
                    .setBorder(new SolidBorder(BLACK, 1.2f));

            /* ── ROW 1: 3-COLUMN BRAND / INVOICE TITLE / ORDER META ── */
            Table topGrid = new Table(UnitValue.createPercentArray(new float[]{26, 40, 34}))
                    .useAllAvailableWidth();

            Cell brandCell = new Cell()
                    .setBorder(Border.NO_BORDER)
                    .setBorderRight(new SolidBorder(BLACK, 0.8f))
                    .setPadding(8f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE);
            if (logoImg != null) {
                logoImg.scaleToFit(42f, 42f);
                brandCell.add(logoImg);
            }
            brandCell.add(para("RAJBHOG", bold, 14f, MAROON).setCharacterSpacing(1.5f).setMarginTop(2f));
            brandCell.add(para("Everyday Kirana, Delivered with Care.", italic, 6.8f, MUTED).setMarginTop(1f));
            topGrid.addCell(brandCell);

            Cell centerHead = new Cell()
                    .setBorder(Border.NO_BORDER)
                    .setBorderRight(new SolidBorder(BLACK, 0.8f))
                    .setPadding(0);
            Table centerInner = new Table(1).useAllAvailableWidth();
            centerInner.addCell(new Cell()
                    .add(para("Retail / Tax Invoice", bold, 10f, BLACK))
                    .add(para("Packing Slip & Shipping Label", regular, 8.5f, MUTED).setMarginTop(1f))
                    .setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 0.8f))
                    .setPadding(7f));
            centerInner.addCell(new Cell()
                    .add(para("Carrier: RAJBHOG Local Express", bold, 9f, BLACK))
                    .add(para("Items: " + totalQty(order.getItems()) + " Pack(s)  |  PIN: " + pincode, regular, 7.6f, MUTED).setMarginTop(2f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(7f));
            centerHead.add(centerInner);
            topGrid.addCell(centerHead);

            Cell metaCell = new Cell()
                    .setBorder(Border.NO_BORDER)
                    .setPadding(8f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE);
            metaCell.add(para("Order Date: " + createdStr, regular, 7.8f, BLACK));
            metaCell.add(para("Order No: " + orderNo, bold, 8.2f, BLACK).setMarginTop(2.5f));
            metaCell.add(para("Delivery Type: SAME DAY | LOCAL", regular, 7.5f, MUTED).setMarginTop(2.5f));
            metaCell.add(para("Origin: Nokha (802215)", regular, 7.5f, MUTED).setMarginTop(2f));
            metaCell.add(para("Dest. PIN: " + pincode, bold, 7.8f, BLACK).setMarginTop(2f));
            topGrid.addCell(metaCell);

            outer.addCell(new Cell().add(topGrid).setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 0.9f)).setPadding(0));

            /* ── ROW 2: PAYMENT MODE STRIP + SELLER GSTIN / PAN ── */
            Table sellerRow = new Table(UnitValue.createPercentArray(new float[]{28, 72}))
                    .useAllAvailableWidth();
            Cell payBadgeCell = new Cell()
                    .setBorder(Border.NO_BORDER)
                    .setBorderRight(new SolidBorder(BLACK, 0.8f))
                    .setPadding(7f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE);
            if (isCod) {
                payBadgeCell.setBackgroundColor(BLACK);
                payBadgeCell.add(para("COD : COLLECT Rs. " + fmtMoney(order.getFinalAmount()), bold, 9.2f, WHITE));
                payBadgeCell.add(para("Mode: Cash / UPI on Delivery", regular, 7.2f, WHITE).setMarginTop(1.5f));
            } else {
                payBadgeCell.setBackgroundColor(isPaid ? GREEN_BG : LIGHT_BG);
                payBadgeCell.add(para("PREPAID : " + payMethodLabel, bold, 9.2f, isPaid ? GREEN : BLACK));
                payBadgeCell.add(para(isPaid ? "STAMP: PAID (DO NOT COLLECT CASH)" : "Status: " + nvl(String.valueOf(order.getPaymentStatus()), "PENDING"),
                        bold, 7.2f, isPaid ? GREEN : MUTED).setMarginTop(1.5f));
            }
            sellerRow.addCell(payBadgeCell);

            sellerRow.addCell(new Cell()
                    .add(para("Sold By (Seller's Address): " + STORE_ADDRESS, regular, 7.6f, BLACK))
                    .add(para("GSTIN: " + STORE_GSTIN + "  |  PAN: " + STORE_PAN + "  |  INVOICE NO: RB-" + orderNo,
                            bold, 7.6f, BLACK).setMarginTop(2.5f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(7f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            outer.addCell(new Cell().add(sellerRow).setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 0.9f)).setPadding(0));

            /* ── ROW 3: DELIVER TO + FROM (RETURN HERE IF UNDELIVERED) ── */
            Table addrRow = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .useAllAvailableWidth();
            String custName = nvl(order.getCustomerName(), "Customer");
            String custPhone = nvl(order.getCustomerPhone(), "Not provided");
            String addr = nvl(order.getDeliveryAddress(), "Address on file");

            addrRow.addCell(new Cell()
                    .add(para("Deliver To", bold, 9.5f, BLACK))
                    .add(para(custName, bold, 8.8f, BLACK).setMarginTop(3f))
                    .add(para("Phone: " + custPhone, bold, 8f, BLACK).setMarginTop(1.5f))
                    .add(para(addr, regular, 8f, MUTED).setMultipliedLeading(1.25f).setMarginTop(2f))
                    .add(para("Delivery Hours: 7:00 AM to 9:30 PM (Monday to Sunday)", bold, 7.4f, BLACK).setMarginTop(3f))
                    .setBorder(Border.NO_BORDER)
                    .setBorderRight(new SolidBorder(BLACK, 0.8f))
                    .setPadding(8f));

            addrRow.addCell(new Cell()
                    .add(para("From (Return here if undelivered)", bold, 9.5f, BLACK))
                    .add(para("RAJBHOG RETAIL STORE", bold, 8.5f, BLACK).setMarginTop(3f))
                    .add(para("Main Road, Nokha, Near Sasaram Highway", regular, 8f, MUTED).setMarginTop(2f))
                    .add(para("Rohtas, Bihar - 802215", regular, 8f, MUTED).setMarginTop(1.5f))
                    .add(para("Support: +91 98765 43210  |  rajbhogstore@gmail.com", regular, 7.4f, BLACK).setMarginTop(3f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(8f));

            outer.addCell(new Cell().add(addrRow).setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 0.9f)).setPadding(0));

            /* ── ROW 4: BARCODE & SHIPMENT META ── */
            Barcode128 barcode = new Barcode128(pdf);
            barcode.setCode(orderNo);
            barcode.setCodeType(Barcode128.CODE128);
            barcode.setBarHeight(28f);
            barcode.setFont(regular);
            barcode.setSize(7.5f);
            barcode.setBaseline(8f);
            Image barcodeImg = new Image(barcode.createFormXObject(BLACK, BLACK, pdf));
            barcodeImg.scaleToFit(170f, 40f);

            Table barRow = new Table(UnitValue.createPercentArray(new float[]{45, 35, 20}))
                    .useAllAvailableWidth();
            barRow.addCell(new Cell()
                    .add(para("Order Ref. No: " + orderNo, bold, 7.6f, BLACK))
                    .add(para("Invoice Date: " + dateLong, regular, 7.4f, MUTED).setMarginTop(1f))
                    .add(barcodeImg.setMarginTop(4f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(8f));
            barRow.addCell(new Cell()
                    .add(para("AWB / Dispatch ID: RB-" + orderNo, bold, 7.6f, BLACK))
                    .add(para("Shipping Date: " + dateLong, regular, 7.4f, MUTED).setMarginTop(1f))
                    .add(para("Courier: RAJBHOG Express", regular, 7.4f, MUTED).setMarginTop(4f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(8f));
            barRow.addCell(new Cell()
                    .add(para("Shipment Part: 1 of 1", bold, 7.6f, BLACK).setTextAlignment(TextAlignment.RIGHT))
                    .add(para("GSTIN: " + STORE_GSTIN, regular, 7f, MUTED).setTextAlignment(TextAlignment.RIGHT).setMarginTop(3f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(8f));

            outer.addCell(new Cell().add(barRow).setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 0.9f)).setPadding(0));

            /* ── TRANSACTION NATURE LINE ── */
            outer.addCell(new Cell()
                    .add(para("Nature of Transaction: Sale  |  Order No.: " + orderNo + "  |  This is a computer generated packing slip & tax invoice",
                            bold, 7.4f, BLACK))
                    .setBackgroundColor(LIGHT_BG)
                    .setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 0.9f))
                    .setPadding(5.5f));

            /* ── ROW 5: ITEMIZED GST & PRICING TABLE ── */
            List<OrderItemResponse> itemList = order.getItems() != null
                    ? order.getItems()
                    : Collections.emptyList();

            Table manifest = new Table(UnitValue.createPercentArray(new float[]{28, 8, 8, 11, 11, 11, 7, 8, 8}))
                    .useAllAvailableWidth();
            String[] hdrs = {
                    "Item & Pack", "HSN", "Qty", "Sale Price", "Net Amt",
                    "Taxable Val", "GST%", "Tax Amt", "Total"
            };
            TextAlignment[] aligns = {
                    TextAlignment.LEFT, TextAlignment.CENTER, TextAlignment.CENTER,
                    TextAlignment.RIGHT, TextAlignment.RIGHT, TextAlignment.RIGHT,
                    TextAlignment.CENTER, TextAlignment.RIGHT, TextAlignment.RIGHT
            };
            for (int c = 0; c < hdrs.length; c++) {
                manifest.addHeaderCell(new Cell()
                        .add(para(hdrs[c], bold, 7.1f, BLACK).setTextAlignment(aligns[c]))
                        .setBackgroundColor(LIGHT_BG)
                        .setBorder(Border.NO_BORDER)
                        .setBorderBottom(new SolidBorder(BLACK, 0.8f))
                        .setPadding(4.5f));
            }

            BigDecimal totalTaxable = BigDecimal.ZERO;
            BigDecimal totalTax = BigDecimal.ZERO;
            BigDecimal gstRate = new BigDecimal("5.0");
            BigDecimal gstDivisor = new BigDecimal("1.05");

            for (OrderItemResponse it : itemList) {
                BigDecimal lineTotal = safe(it.getTotalPrice());
                BigDecimal taxable = lineTotal.divide(gstDivisor, 2, RoundingMode.HALF_UP);
                BigDecimal taxAmt = lineTotal.subtract(taxable);
                totalTaxable = totalTaxable.add(taxable);
                totalTax = totalTax.add(taxAmt);

                Border rb = new DashedBorder(BLACK, 0.4f);
                String namePack = truncate(nvl(it.getProductName(), "-") + " (" + nvl(it.getUnit(), "-") + ")", 36);
                manifest.addCell(itemCell(namePack, bold, 7.2f, rb, TextAlignment.LEFT));
                manifest.addCell(itemCell("1006", regular, 7f, rb, TextAlignment.CENTER));
                manifest.addCell(itemCell(String.valueOf(it.getQuantity()), bold, 7.2f, rb, TextAlignment.CENTER));
                BigDecimal unitPrice = it.getPrice() != null
                        ? it.getPrice()
                        : (it.getQuantity() != null && it.getQuantity() > 0
                                ? lineTotal.divide(BigDecimal.valueOf(it.getQuantity()), 2, RoundingMode.HALF_UP)
                                : lineTotal);
                manifest.addCell(itemCell(fmtMoney(unitPrice), regular, 7.1f, rb, TextAlignment.RIGHT));
                manifest.addCell(itemCell(fmtMoney(lineTotal), regular, 7.1f, rb, TextAlignment.RIGHT));
                manifest.addCell(itemCell(fmtMoney(taxable), regular, 7.1f, rb, TextAlignment.RIGHT));
                manifest.addCell(itemCell(gstRate.toPlainString() + "%", regular, 7f, rb, TextAlignment.CENTER));
                manifest.addCell(itemCell(fmtMoney(taxAmt), regular, 7.1f, rb, TextAlignment.RIGHT));
                manifest.addCell(itemCell(fmtMoney(lineTotal), bold, 7.2f, rb, TextAlignment.RIGHT));
            }

            BigDecimal discount = safe(order.getDiscount());
            if (discount.compareTo(BigDecimal.ZERO) > 0) {
                Border rb = new DashedBorder(BLACK, 0.4f);
                manifest.addCell(itemCell("Coupon / Wallet Discount", regular, 7.1f, rb, TextAlignment.LEFT));
                manifest.addCell(itemCell("-", regular, 7f, rb, TextAlignment.CENTER));
                manifest.addCell(itemCell("-", regular, 7f, rb, TextAlignment.CENTER));
                manifest.addCell(itemCell("-" + fmtMoney(discount), bold, 7.1f, rb, TextAlignment.RIGHT));
                manifest.addCell(itemCell("-" + fmtMoney(discount), bold, 7.1f, rb, TextAlignment.RIGHT));
                manifest.addCell(itemCell("-", regular, 7f, rb, TextAlignment.RIGHT));
                manifest.addCell(itemCell("-", regular, 7f, rb, TextAlignment.CENTER));
                manifest.addCell(itemCell("0.00", regular, 7f, rb, TextAlignment.RIGHT));
                manifest.addCell(itemCell("-" + fmtMoney(discount), bold, 7.1f, rb, TextAlignment.RIGHT));
            }

            // Totals Row
            manifest.addCell(itemCell("Total", bold, 7.8f, Border.NO_BORDER, TextAlignment.LEFT).setBackgroundColor(LIGHT_BG));
            manifest.addCell(itemCell("", bold, 7.5f, Border.NO_BORDER, TextAlignment.CENTER).setBackgroundColor(LIGHT_BG));
            manifest.addCell(itemCell(String.valueOf(totalQty(itemList)), bold, 7.5f, Border.NO_BORDER, TextAlignment.CENTER).setBackgroundColor(LIGHT_BG));
            manifest.addCell(itemCell("", bold, 7.5f, Border.NO_BORDER, TextAlignment.RIGHT).setBackgroundColor(LIGHT_BG));
            manifest.addCell(itemCell(fmtMoney(order.getFinalAmount()), bold, 7.6f, Border.NO_BORDER, TextAlignment.RIGHT).setBackgroundColor(LIGHT_BG));
            manifest.addCell(itemCell(fmtMoney(totalTaxable), bold, 7.5f, Border.NO_BORDER, TextAlignment.RIGHT).setBackgroundColor(LIGHT_BG));
            manifest.addCell(itemCell("", bold, 7.5f, Border.NO_BORDER, TextAlignment.CENTER).setBackgroundColor(LIGHT_BG));
            manifest.addCell(itemCell(fmtMoney(totalTax), bold, 7.5f, Border.NO_BORDER, TextAlignment.RIGHT).setBackgroundColor(LIGHT_BG));
            manifest.addCell(itemCell("Rs." + fmtMoney(order.getFinalAmount()), bold, 8f, Border.NO_BORDER, TextAlignment.RIGHT).setBackgroundColor(LIGHT_BG));

            outer.addCell(new Cell().add(manifest).setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 0.9f)).setPadding(4f));

            /* ── ROW 6: BILLING ADDRESS + REGISTERED STORE + QR & SIGNATORY ── */
            Table footerTop = new Table(UnitValue.createPercentArray(new float[]{46, 54}))
                    .useAllAvailableWidth();
            footerTop.addCell(new Cell()
                    .add(para("Customer Billing Address:", bold, 7.8f, BLACK))
                    .add(para(custName, bold, 7.6f, BLACK).setMarginTop(2f))
                    .add(para(addr, regular, 7.3f, MUTED).setMultipliedLeading(1.25f).setMarginTop(1.5f))
                    .setBorder(Border.NO_BORDER)
                    .setBorderRight(new SolidBorder(BLACK, 0.8f))
                    .setPadding(7f));
            footerTop.addCell(new Cell()
                    .add(para("Registered Address for RAJBHOG RETAIL:", bold, 7.8f, BLACK))
                    .add(para(STORE_ADDRESS + " | GSTIN: " + STORE_GSTIN, regular, 7.3f, MUTED).setMarginTop(2f))
                    .add(para("Every pack is quality-checked and sealed fresh before dispatch.", regular, 7.1f, MUTED).setMarginTop(2f))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(7f));
            outer.addCell(new Cell().add(footerTop).setBorder(Border.NO_BORDER)
                    .setBorderBottom(new SolidBorder(BLACK, 0.9f)).setPadding(0));

            BarcodeQRCode qr = new BarcodeQRCode("https://rajbhog-store.netlify.app/user/orders/" + orderNo);
            Image qrImg = new Image(qr.createFormXObject(BLACK, pdf));
            qrImg.scaleToFit(46f, 46f);

            Table termsRow = new Table(UnitValue.createPercentArray(new float[]{42, 42, 16}))
                    .useAllAvailableWidth();
            termsRow.addCell(new Cell()
                    .add(para("Terms and Conditions:", bold, 7.2f, BLACK))
                    .add(para("1. Computer-generated packing slip & tax invoice.", regular, 6.6f, MUTED).setMarginTop(1.5f))
                    .add(para("2. All figures are shown in INR inclusive of GST.", regular, 6.6f, MUTED).setMarginTop(1f))
                    .add(para("3. Subject to Rohtas (Bihar) jurisdiction.", regular, 6.6f, MUTED).setMarginTop(1f))
                    .setBorder(Border.NO_BORDER)
                    .setBorderRight(new SolidBorder(BLACK, 0.6f))
                    .setPadding(7f));
            termsRow.addCell(new Cell()
                    .add(para("Returns Terms and Conditions:", bold, 7.2f, BLACK))
                    .add(para("1. Damaged or wrong items are eligible for same-day return.", regular, 6.6f, MUTED).setMarginTop(1.5f))
                    .add(para("2. Keep original product seal and packaging intact.", regular, 6.6f, MUTED).setMarginTop(1f))
                    .add(para("3. Refunds credit directly to your RAJBHOG Wallet.", regular, 6.6f, MUTED).setMarginTop(1f))
                    .setBorder(Border.NO_BORDER)
                    .setBorderRight(new SolidBorder(BLACK, 0.6f))
                    .setPadding(7f));
            termsRow.addCell(new Cell()
                    .add(qrImg.setHorizontalAlignment(HorizontalAlignment.CENTER))
                    .add(para("For RAJBHOG", bold, 6.8f, BLACK).setTextAlignment(TextAlignment.CENTER).setMarginTop(2f))
                    .add(para("(Authorised Signatory)", regular, 6f, MUTED).setTextAlignment(TextAlignment.CENTER))
                    .setBorder(Border.NO_BORDER)
                    .setPadding(6f)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE));

            outer.addCell(new Cell().add(termsRow).setBorder(Border.NO_BORDER).setPadding(0));

            doc.add(outer);
            doc.add(para("For any concern / feedback related to your order, call RAJBHOG care on +91 98765 43210 or email rajbhogstore@gmail.com",
                    bold, 7.4f, MUTED).setTextAlignment(TextAlignment.CENTER).setMarginTop(6f));

            doc.close();
            return baos.toByteArray();
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Receipt generation failed: " + e.getMessage());
        }
    }

    private Image loadLogoImage() {
        try (InputStream is = getClass().getClassLoader().getResourceAsStream("static/invoice/logo.png")) {
            if (is == null) return null;
            return new Image(ImageDataFactory.create(is.readAllBytes()));
        } catch (Exception ignored) {
            return null;
        }
    }

    private Cell itemCell(String txt, PdfFont font, float size, Border bottom, TextAlignment align) {
        return new Cell()
                .add(para(txt, font, size, BLACK).setTextAlignment(align))
                .setBorder(Border.NO_BORDER)
                .setBorderBottom(bottom)
                .setPadding(4f)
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
        return m.find() ? m.group(1) : "802215";
    }

    private int totalQty(List<OrderItemResponse> items) {
        if (items == null) return 0;
        int sum = 0;
        for (OrderItemResponse it : items) {
            sum += it.getQuantity();
        }
        return sum;
    }

    private String truncate(String s, int max) {
        if (s == null || s.length() <= max) return s == null ? "" : s;
        return s.substring(0, max - 1) + "…";
    }
}
