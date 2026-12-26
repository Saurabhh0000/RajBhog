package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.response.ChatResponse;
import com.rajbhog.dto.response.ChatResponse.ProductSnippet;
import com.rajbhog.dto.response.ChatResponse.QuickAction;
import com.rajbhog.dto.response.StoreSettingResponse;
import com.rajbhog.entity.Coupon;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.Payment;
import com.rajbhog.entity.Product;
import com.rajbhog.entity.ProductVariant;
import com.rajbhog.entity.User;
import com.rajbhog.entity.WalletTransaction;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.PaymentRepository;
import com.rajbhog.repository.ProductRepository;
import com.rajbhog.repository.ProductVariantRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.repository.WalletTransactionRepository;
import com.rajbhog.service.ChatbotService;
import com.rajbhog.service.CouponService;
import com.rajbhog.service.StoreSettingService;
import com.rajbhog.service.WalletService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ChatbotServiceImpl implements ChatbotService {

    private static final String BOT_NAME = "BhogMitra";
    private static final Pattern ORDER_NUM_PATTERN = Pattern.compile("\\b(OD\\d{6,})\\b", Pattern.CASE_INSENSITIVE);
    private static final DateTimeFormatter SHORT_DT = DateTimeFormatter.ofPattern("dd MMM, hh:mm a");

    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final StoreSettingService storeSettingService;
    private final CouponService couponService;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;

    @Override
    public ChatResponse reply(String rawMessage, String userEmail) {
        String msg = rawMessage == null ? "" : rawMessage.trim();
        String lower = msg.toLowerCase(Locale.ROOT);
        User currentUser = (userEmail != null && !userEmail.isBlank())
                ? userRepository.findByEmail(userEmail).orElse(null)
                : null;
        boolean loggedIn = currentUser != null;
        String firstName = (loggedIn && currentUser.getFullName() != null && !currentUser.getFullName().isBlank())
                ? currentUser.getFullName().trim().split("\\s+")[0]
                : "Friend";

        StoreSettingResponse settings = storeSettingService.getPublicSettings();
        String hoursLabel = storeSettingService.formatServiceHoursLabel(settings);
        boolean isOpen = storeSettingService.isServiceOpenNow(settings);

        // 1. Recent payments & transactions
        if (containsAny(lower, "recent payment", "transaction", "my payment", "payment history", "passbook", "paid", "failed payment", "money deducted")) {
            return handleRecentPaymentsIntent(currentUser, firstName, loggedIn);
        }

        // 2. Refund process & cancellations
        if (containsAny(lower, "refund", "money back", "cancel", "return", "damaged", "quality check", "qc", "exchange")) {
            return handleRefundAndReturnIntent(firstName, loggedIn);
        }

        // 3. Order tracking (explicit OD... or order/track intent)
        Matcher orderMatcher = ORDER_NUM_PATTERN.matcher(msg);
        if (orderMatcher.find() || containsAny(lower, "track", "my order", "order status", "where is my", "delivery otp")) {
            return handleOrderIntent(currentUser, firstName, orderMatcher.find(0) ? orderMatcher.group(1).toUpperCase(Locale.ROOT) : null, loggedIn);
        }

        // 4. Wallet balance
        if (containsAny(lower, "wallet", "balance", "cashback", "credit")) {
            return handleWalletIntent(currentUser, firstName, loggedIn);
        }

        // 5. Store hours / open status / maintenance
        if (containsAny(lower, "timing", "time", "open", "close", "hour", "when", "available", "maintenance")) {
            String statusLine = settings.isMaintenanceMode()
                    ? "Right now we're doing a quick maintenance update, so new orders are temporarily paused."
                    : (isOpen
                            ? "Good news — we are **OPEN right now** and delivering fresh orders today!"
                            : "We are **currently closed** for the day and will reopen at **" + settings.getServiceStartTime() + " IST**.");
            return buildReply(
                    "Namaste " + firstName + "! Our store serves daily from **" + hoursLabel + " IST**.\n" + statusLine,
                    List.of(
                            action("Browse Categories", loggedIn ? "/user/categories" : "/#categories"),
                            action("Contact Support", loggedIn ? "/user/support" : "/contact")
                    ),
                    List.of()
            );
        }

        // 6. Offers, coupons & discounts
        if (containsAny(lower, "coupon", "offer", "discount", "promo", "deal", "sale", "code")) {
            List<Coupon> banners = couponService.getPublicBannerCoupons();
            if (banners.isEmpty()) {
                return buildReply(
                        "Check our storefront offers bar or your Cart page during checkout — any eligible seasonal coupons and wallet rewards appear automatically!",
                        List.of(action(loggedIn ? "View Cart" : "Sign In for Offers", loggedIn ? "/user/cart" : "/login")),
                        List.of()
                );
            }
            StringBuilder sb = new StringBuilder("I'd love to help you save, " + firstName + "! Here are our active **RAJBHOG Offers**:\n");
            banners.stream().limit(3).forEach(c -> {
                String val = String.valueOf(c.getDiscountType()).equals("PERCENT")
                        ? c.getDiscountValue().stripTrailingZeros().toPlainString() + "% OFF"
                        : "₹" + c.getDiscountValue().stripTrailingZeros().toPlainString() + " OFF";
                sb.append("• Code **").append(c.getCode()).append("** — ").append(val)
                        .append(" (Min order ₹").append(c.getMinOrderAmount().stripTrailingZeros().toPlainString()).append(")\n");
            });
            return buildReply(
                    sb.toString().trim(),
                    List.of(action(loggedIn ? "Go to Cart" : "Shop & Apply", loggedIn ? "/user/cart" : "/#featured")),
                    List.of()
            );
        }

        // 7. Payment methods
        if (containsAny(lower, "payment", "pay", "cod", "cash on delivery", "upi", "card", "razorpay")) {
            List<String> enabled = new ArrayList<>();
            if (settings.isEnableOnline()) enabled.add("**UPI / Cards / NetBanking** (secured via Razorpay)");
            if (settings.isEnableCod()) enabled.add("**Cash on Delivery (COD)** — pay Cash or UPI at your doorstep");
            enabled.add("**RAJBHOG Wallet** — instant 1-tap checkout");
            return buildReply(
                    "We keep payments simple and safe for you:\n• " + String.join("\n• ", enabled)
                            + "\n\nFor online payments, your order is placed **only after payment is verified** — so if a payment fails, you are never stuck with an unpaid order.",
                    List.of(action(loggedIn ? "View Cart" : "Sign In", loggedIn ? "/user/cart" : "/login")),
                    List.of()
            );
        }

        // 8. Delivery area & speed
        if (containsAny(lower, "delivery", "deliver", "area", "nokha", "sasaram", "location", "radius", "pincode", "shipping")) {
            return buildReply(
                    "We deliver fresh groceries across **Nokha, Sasaram & nearby areas within a 10 km radius** of our store.\n"
                            + "• **Same-day doorstep delivery** during **" + hoursLabel + " IST**\n"
                            + "• **Live rider tracking** + **4-digit OTP handoff** so your order reaches safely.\n"
                            + (loggedIn ? "• You can also tap the **Location** pill in the top bar to save your live GPS address!" : ""),
                    List.of(action("Contact Us", loggedIn ? "/user/support" : "/contact")),
                    List.of()
            );
        }

        // 9. About RAJBHOG / Quality / Purity
        if (containsAny(lower, "about rajbhog", "who are you", "quality", "pure", "fresh", "genuine", "trust")) {
            return buildReply(
                    "\"जो भी खाए, दोस्त बन जाए\" — that's our promise at **RAJBHOG**!\n"
                            + "We're your trusted neighbourhood kirana in **Nokha, Bihar**, offering handpicked grains, pure desi ghee, cold-pressed oils, and spices — every pack quality-checked before dispatch.",
                    List.of(action("Explore Store", loggedIn ? "/user/categories" : "/#categories")),
                    List.of()
            );
        }

        // 10. Login / Account / OTP / Google
        if (containsAny(lower, "login", "sign in", "otp", "google", "account", "password")) {
            return buildReply(
                    "Signing in to RAJBHOG takes just seconds — **no password needed**!\n"
                            + "• Use **Email OTP** (a 6-digit code sent to your inbox) or\n"
                            + "• Tap **Continue with Google** for 1-click sign-in.",
                    List.of(action(loggedIn ? "Account Settings" : "Sign In Now", loggedIn ? "/user/settings" : "/login")),
                    List.of()
            );
        }

        // 11. Bulk / Party / Festival orders
        if (containsAny(lower, "bulk", "wedding", "party", "wholesale", "large order", "function")) {
            return buildReply(
                    "Planning a family function, festival, or bulk kitchen restock? We'd be happy to help with custom quantities and pricing!\n"
                            + "Reach out via **Contact Support** or email **rajbhogstore@gmail.com** with your item list.",
                    List.of(action(loggedIn ? "Open Support" : "Contact Us", loggedIn ? "/user/support" : "/contact")),
                    List.of()
            );
        }

        // 12. Support / Contact
        if (containsAny(lower, "contact", "support", "help", "phone", "email", "complaint", "issue", "human", "agent")) {
            return buildReply(
                    "I'm always here, and our store team is just a message away too:\n"
                            + "• **Email**: rajbhogstore@gmail.com\n"
                            + "• **Store**: Nokha, Sasaram, Rohtas, Bihar — 802215\n"
                            + "• **Support Ticket**: Raise a ticket anytime and get live updates.",
                    List.of(action(loggedIn ? "Open Support" : "Contact Us", loggedIn ? "/user/support" : "/contact")),
                    List.of()
            );
        }

        // 13. Thank you / Farewell
        if (containsAny(lower, "thank", "shukriya", "dhanyawad", "bye", "awesome", "great", "helpful")) {
            return buildReply(
                    "You're most welcome, " + firstName + "! It's always a pleasure helping you. Have a wonderful day ahead — feel free to ping me anytime!",
                    List.of(action("Browse Store", loggedIn ? "/user/categories" : "/#categories")),
                    List.of()
            );
        }

        // 14. Product search by keyword
        List<ProductSnippet> matches = searchProducts(lower);
        if (!matches.isEmpty()) {
            return buildReply(
                    "Here are matching items I found in our RAJBHOG catalogue for you:",
                    List.of(action("Browse All Categories", loggedIn ? "/user/categories" : "/#categories")),
                    matches
            );
        }

        // 15. Greeting
        if (containsAny(lower, "hi", "hello", "hey", "namaste", "hlo", "good morning", "good evening", "good afternoon")) {
            return buildReply(
                    "Namaste " + firstName + "! I'm **" + BOT_NAME + "**, your RAJBHOG assistant.\n"
                            + "How can I help you today? Ask me about **product prices**, **recent payments**, **refunds**, **active coupons**, or **your orders**!",
                    List.of(
                            action("Browse Categories", loggedIn ? "/user/categories" : "/#categories"),
                            action(loggedIn ? "My Orders" : "Sign In", loggedIn ? "/user/orders" : "/login")
                    ),
                    List.of()
            );
        }

        // Default helpful fallback
        return buildReply(
                "I'm **" + BOT_NAME + "**, your RAJBHOG store assistant! Here are a few things I can help you with right away:\n"
                        + "• **Products & Prices** (try: *\"ghee price\"* or *\"atta\"*)\n"
                        + "• **Recent Payments & Wallet** (try: *\"recent payments\"* or *\"wallet balance\"*)\n"
                        + "• **Refund Process & 24h Returns**\n"
                        + "• **Store Timings** (" + hoursLabel + " IST) & **Order Tracking**",
                List.of(
                        action("Explore Store", loggedIn ? "/user/categories" : "/#categories"),
                        action("Contact Support", loggedIn ? "/user/support" : "/contact")
                ),
                List.of()
        );
    }

    private ChatResponse handleRecentPaymentsIntent(User user, String firstName, boolean loggedIn) {
        if (!loggedIn) {
            return buildReply(
                    "Please **Sign In** so I can securely show your recent order payments, transaction IDs, and wallet passbook!",
                    List.of(action("Sign In Now", "/login")),
                    List.of()
            );
        }

        List<Order> recentOrders = orderRepository.findByUserOrderByCreatedAtDesc(user);
        List<WalletTransaction> walletTxns = walletTransactionRepository.findByUserOrderByCreatedAtDesc(user);

        if (recentOrders.isEmpty() && walletTxns.isEmpty()) {
            return buildReply(
                    "Hi " + firstName + ", you don't have any payment or wallet transactions yet. Once you place an order, all your payment receipts and refunds will appear here!",
                    List.of(action("Explore Store", "/user/categories"), action("My Wallet", "/user/wallet")),
                    List.of()
            );
        }

        StringBuilder sb = new StringBuilder("Here is a summary of your recent payments & transactions, **" + firstName + "**:\n");
        int shownOrders = 0;
        for (Order o : recentOrders) {
            if (shownOrders >= 3) break;
            Payment p = paymentRepository.findByOrder(o).orElse(null);
            BigDecimal amt = o.getFinalAmount() != null ? o.getFinalAmount() : BigDecimal.ZERO;
            String method = p != null && p.getPaymentMethod() != null
                    ? p.getPaymentMethod().name()
                    : (o.getPaymentMethod() != null ? o.getPaymentMethod().name() : "COD");
            String status = p != null && p.getPaymentStatus() != null
                    ? p.getPaymentStatus().name()
                    : (o.getPaymentStatus() != null ? o.getPaymentStatus().name() : "PENDING");
            sb.append("• **#").append(o.getOrderNumber()).append("** — ₹").append(amt)
                    .append(" (").append(method).append(" · ").append(status).append(")");
            if (p != null && p.getTransactionId() != null && !p.getTransactionId().isBlank()) {
                sb.append(" · Ref: `").append(p.getTransactionId()).append("`");
            }
            sb.append("\n");
            shownOrders++;
        }

        if (!walletTxns.isEmpty()) {
            WalletTransaction latest = walletTxns.get(0);
            sb.append("\nLatest Wallet Activity: **").append(latest.getType()).append(" ₹")
                    .append(latest.getAmount()).append("** (")
                    .append(latest.getCreatedAt() != null ? latest.getCreatedAt().format(SHORT_DT) : "Recent")
                    .append(")");
        }

        return buildReply(
                sb.toString().trim(),
                List.of(action("View My Orders", "/user/orders"), action("Open Wallet Passbook", "/user/wallet")),
                List.of()
        );
    }

    private ChatResponse handleRefundAndReturnIntent(String firstName, boolean loggedIn) {
        return buildReply(
                "No worries, " + firstName + " — here is exactly how our **Refund & Return Process** works:\n"
                        + "1. **Order Cancellation**: Cancel anytime before packing. If already confirmed, a small 10% fee applies; any prepaid/wallet amount is refunded **instantly to your RAJBHOG Wallet**.\n"
                        + "2. **24-Hour Auto-Cancel**: If an order isn't delivered within 24 hours, it's auto-cancelled with a **100% full refund** (including wallet balance) to your Wallet.\n"
                        + "3. **24-Hour Return & QC**: Request a return within 24 hours of delivery. Our rider picks it up & checks quality at your doorstep — once QC passes, the refund hits your **RAJBHOG Wallet immediately**.\n"
                        + "4. **Failed Online Payment**: If Razorpay payment fails, no order is placed; any bank hold auto-reverses in 5–7 working days.",
                loggedIn
                        ? List.of(action("My Orders", "/user/orders"), action("My Wallet", "/user/wallet"))
                        : List.of(action("Sign In", "/login"), action("Contact Us", "/contact")),
                List.of()
        );
    }

    private ChatResponse handleOrderIntent(User user, String firstName, String orderNumber, boolean loggedIn) {
        if (!loggedIn) {
            return buildReply(
                    "Please **Sign In** to check your live order status, delivery partner details, or 4-digit delivery OTP.",
                    List.of(action("Sign In Now", "/login")),
                    List.of()
            );
        }

        if (orderNumber != null) {
            Order order = orderRepository.findByOrderNumber(orderNumber).orElse(null);
            if (order == null || !order.getUser().getId().equals(user.getId())) {
                return buildReply(
                        "Sorry " + firstName + ", I couldn't find order **#" + orderNumber + "** on your account. Please check your Orders page.",
                        List.of(action("View My Orders", "/user/orders")),
                        List.of()
                );
            }
            return buildReply(
                    formatOrderSummary(order),
                    List.of(action("Open Order Details", "/user/orders/" + order.getOrderNumber())),
                    List.of()
            );
        }

        List<Order> recent = orderRepository.findByUserOrderByCreatedAtDesc(user);
        if (recent.isEmpty()) {
            return buildReply(
                    "You haven't placed any orders yet, " + firstName + "! Explore our fresh kitchen staples and place your first order today.",
                    List.of(action("Browse Categories", "/user/categories")),
                    List.of()
            );
        }
        Order latest = recent.get(0);
        return buildReply(
                "Here is your latest order:\n" + formatOrderSummary(latest),
                List.of(
                        action("Open Order Details", "/user/orders/" + latest.getOrderNumber()),
                        action("All Orders", "/user/orders")
                ),
                List.of()
        );
    }

    private String formatOrderSummary(Order order) {
        StringBuilder sb = new StringBuilder();
        sb.append("• **Order**: #").append(order.getOrderNumber()).append("\n");
        sb.append("• **Status**: ").append(order.getOrderStatus()).append("\n");
        sb.append("• **Amount**: ₹").append(order.getFinalAmount() != null ? order.getFinalAmount() : BigDecimal.ZERO);
        if (order.getOrderStatus() == OrderStatus.OUT_FOR_DELIVERY && order.getDeliveryOtp() != null) {
            sb.append("\n• **Delivery OTP**: `").append(order.getDeliveryOtp()).append("` (share with rider at doorstep)");
        }
        return sb.toString();
    }

    private ChatResponse handleWalletIntent(User user, String firstName, boolean loggedIn) {
        if (!loggedIn) {
            return buildReply(
                    "Please **Sign In** to view your RAJBHOG Wallet balance, refunds, and expiring bonus credits.",
                    List.of(action("Sign In Now", "/login")),
                    List.of()
            );
        }
        BigDecimal balance = walletService.getWalletBalance(user);
        return buildReply(
                "Hi " + firstName + ", your current **RAJBHOG Wallet** balance is **₹" + (balance != null ? balance : BigDecimal.ZERO) + "**.\n"
                        + "You can apply your wallet balance directly at checkout anytime!",
                List.of(action("Open My Wallet", "/user/wallet"), action("Go to Cart", "/user/cart")),
                List.of()
        );
    }

    private List<ProductSnippet> searchProducts(String lowerQuery) {
        String cleaned = lowerQuery
                .replaceAll("\\b(price|cost|rate|how|much|is|of|for|do|you|have|any|available|in|stock|show|me|find|buy|need|want|what|the|a|an)\\b", " ")
                .replaceAll("[^a-z0-9\\s]", " ")
                .trim();
        if (cleaned.length() < 2) {
            return List.of();
        }
        String[] tokens = cleaned.split("\\s+");
        List<Product> allProducts = productRepository.findByIsActiveTrue();
        List<ProductSnippet> results = new ArrayList<>();

        for (Product p : allProducts) {
            String haystack = (p.getName() + " " + (p.getCategory() != null ? p.getCategory().getName() : ""))
                    .toLowerCase(Locale.ROOT);
            boolean matched = false;
            for (String tok : tokens) {
                if (tok.length() >= 2 && haystack.contains(tok)) {
                    matched = true;
                    break;
                }
            }
            if (!matched) continue;

            List<ProductVariant> variants = variantRepository.findByProductIdAndIsActiveTrue(p.getId());
            ProductVariant chosen = variants.isEmpty() ? null : variants.get(0);
            results.add(ProductSnippet.builder()
                    .name(p.getName())
                    .slug(p.getSlug())
                    .unit(chosen != null ? chosen.getUnit() : "Pack")
                    .price(chosen != null ? chosen.getPrice() : null)
                    .inStock(chosen != null && chosen.getStock() != null && chosen.getStock() > 0)
                    .build());
            if (results.size() >= 4) break;
        }
        return results;
    }

    private boolean containsAny(String text, String... keywords) {
        for (String kw : keywords) {
            if (text.contains(kw)) return true;
        }
        return false;
    }

    private QuickAction action(String label, String path) {
        return QuickAction.builder().label(label).path(path).build();
    }

    private ChatResponse buildReply(String reply, List<QuickAction> actions, List<ProductSnippet> products) {
        return ChatResponse.builder()
                .botName(BOT_NAME)
                .reply(reply)
                .actions(actions)
                .products(products)
                .timestamp(LocalDateTime.now())
                .build();
    }
}
