package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.time.LocalDateTime;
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
import com.rajbhog.entity.Product;
import com.rajbhog.entity.ProductVariant;
import com.rajbhog.entity.User;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.ProductRepository;
import com.rajbhog.repository.ProductVariantRepository;
import com.rajbhog.repository.UserRepository;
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

    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final StoreSettingService storeSettingService;
    private final CouponService couponService;
    private final OrderRepository orderRepository;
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

        StoreSettingResponse settings = storeSettingService.getPublicSettings();
        String hoursLabel = storeSettingService.formatServiceHoursLabel(settings);
        boolean isOpen = storeSettingService.isServiceOpenNow(settings);

        // 1. Order tracking (explicit OD... or order/track intent)
        Matcher orderMatcher = ORDER_NUM_PATTERN.matcher(msg);
        if (orderMatcher.find() || containsAny(lower, "track", "my order", "order status", "where is my", "delivery otp")) {
            return handleOrderIntent(currentUser, orderMatcher.find(0) ? orderMatcher.group(1).toUpperCase(Locale.ROOT) : null, loggedIn);
        }

        // 2. Wallet balance
        if (containsAny(lower, "wallet", "balance", "cashback", "credit")) {
            return handleWalletIntent(currentUser, loggedIn);
        }

        // 3. Returns & refunds & cancellations
        if (containsAny(lower, "return", "refund", "cancel", "damaged", "quality check", "qc", "exchange")) {
            return buildReply(
                    "Here is our Return, Cancellation & Refund policy:\n"
                            + "• **24-Hour Returns**: You can request a return within **24 hours of delivery** from your Order Details page.\n"
                            + "• **Doorstep Quality Check**: Our delivery partner inspects the item at pickup; once QC passes, the refund is credited immediately to your **RAJBHOG Wallet**.\n"
                            + "• **24-Hour Auto-Cancel**: Orders not delivered within 24 hours are automatically cancelled with a full wallet/prepaid refund to your RAJBHOG Wallet.",
                    loggedIn
                            ? List.of(action("My Orders", "/user/orders"), action("My Wallet", "/user/wallet"))
                            : List.of(action("Sign In", "/login"), action("Contact Us", "/contact")),
                    List.of()
            );
        }

        // 4. Store hours / open status / maintenance
        if (containsAny(lower, "timing", "time", "open", "close", "hour", "when", "available", "maintenance")) {
            String statusLine = settings.isMaintenanceMode()
                    ? "The store is currently in **temporary maintenance mode**."
                    : (isOpen
                            ? "We are **OPEN right now** and accepting orders for same-day local delivery!"
                            : "We are **currently closed** for new orders and will reopen at **" + settings.getServiceStartTime() + "**.");
            return buildReply(
                    "RAJBHOG service hours are **" + hoursLabel + " IST** daily.\n" + statusLine,
                    List.of(
                            action("Browse Categories", loggedIn ? "/user/categories" : "/#categories"),
                            action("Contact Support", loggedIn ? "/user/support" : "/contact")
                    ),
                    List.of()
            );
        }

        // 5. Offers, coupons & discounts
        if (containsAny(lower, "coupon", "offer", "discount", "promo", "deal", "sale", "code")) {
            List<Coupon> banners = couponService.getPublicBannerCoupons();
            if (banners.isEmpty()) {
                return buildReply(
                        "Check our storefront offers bar or your Cart page during checkout to see any active seasonal coupons and wallet rewards!",
                        List.of(action(loggedIn ? "View Cart" : "Sign In for Offers", loggedIn ? "/user/cart" : "/login")),
                        List.of()
                );
            }
            StringBuilder sb = new StringBuilder("Here are our active **RAJBHOG Offers**:\n");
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

        // 6. Payment methods
        if (containsAny(lower, "payment", "pay", "cod", "cash on delivery", "upi", "card", "razorpay")) {
            List<String> enabled = new ArrayList<>();
            if (settings.isEnableOnline()) enabled.add("UPI / Cards / NetBanking (Razorpay)");
            if (settings.isEnableCod()) enabled.add("Cash on Delivery (COD)");
            enabled.add("RAJBHOG Wallet");
            return buildReply(
                    "Currently supported payment methods:\n• " + String.join("\n• ", enabled)
                            + "\n\nOnline orders are confirmed only after verified payment; COD orders can be paid via Cash or UPI at your doorstep.",
                    List.of(action(loggedIn ? "View Cart" : "Sign In", loggedIn ? "/user/cart" : "/login")),
                    List.of()
            );
        }

        // 7. Delivery area & speed
        if (containsAny(lower, "delivery", "deliver", "area", "nokha", "sasaram", "location", "radius", "pincode", "shipping")) {
            return buildReply(
                    "We deliver across **Nokha, Sasaram & nearby areas within a 10 km radius** of our store.\n"
                            + "• **Same-day local delivery** during **" + hoursLabel + " IST**\n"
                            + "• **Live rider tracking** & **4-digit OTP-verified handoff** for your safety.",
                    List.of(action("Contact Us", loggedIn ? "/user/support" : "/contact")),
                    List.of()
            );
        }

        // 8. Support / Contact
        if (containsAny(lower, "contact", "support", "help", "phone", "email", "complaint", "issue", "human", "agent")) {
            return buildReply(
                    "You can reach the RAJBHOG store team directly:\n"
                            + "• **Email**: rajbhogstore@gmail.com\n"
                            + "• **Address**: Nokha, Sasaram, Rohtas, Bihar — 802215\n"
                            + "• **Support Ticket**: Submit a ticket anytime and track replies live.",
                    List.of(action(loggedIn ? "Open Support" : "Contact Us", loggedIn ? "/user/support" : "/contact")),
                    List.of()
            );
        }

        // 9. Product search by keyword (e.g., "ghee", "atta", "oil", "rice", "bhujia", "price of...")
        List<ProductSnippet> matches = searchProducts(lower);
        if (!matches.isEmpty()) {
            return buildReply(
                    "Here are matching items currently in our RAJBHOG catalogue:",
                    List.of(action("Browse All Categories", loggedIn ? "/user/categories" : "/#categories")),
                    matches
            );
        }

        // 10. Greeting
        if (containsAny(lower, "hi", "hello", "hey", "namaste", "hlo", "good morning", "good evening")) {
            String greetingName = (loggedIn && currentUser.getFullName() != null && !currentUser.getFullName().isBlank())
                    ? currentUser.getFullName().split("\\s+")[0]
                    : "Friend";
            return buildReply(
                    "Namaste " + greetingName + "! I'm **" + BOT_NAME + "**, your RAJBHOG assistant.\n"
                            + "Ask me about **product prices**, **store timings**, **active coupons**, **delivery area**, **returns**, or **your orders**!",
                    List.of(
                            action("Browse Categories", loggedIn ? "/user/categories" : "/#categories"),
                            action(loggedIn ? "My Orders" : "Sign In", loggedIn ? "/user/orders" : "/login")
                    ),
                    List.of()
            );
        }

        // Default helpful fallback
        return buildReply(
                "I'm **" + BOT_NAME + "**! I can help you with:\n"
                        + "• Finding **products & prices** (try: *\"ghee price\"* or *\"atta\"*)\n"
                        + "• **Store timings** (" + hoursLabel + " IST) & **Nokha delivery area**\n"
                        + "• **Active coupon codes** & **payment options**\n"
                        + "• **Order tracking**, **24h returns**, & **wallet balance**",
                List.of(
                        action("Explore Store", loggedIn ? "/user/categories" : "/#categories"),
                        action("Contact Support", loggedIn ? "/user/support" : "/contact")
                ),
                List.of()
        );
    }

    private ChatResponse handleOrderIntent(User user, String orderNumber, boolean loggedIn) {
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
                        "I couldn't find order **#" + orderNumber + "** on your account. Please check your Orders page.",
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
                    "You haven't placed any orders yet! Explore our fresh kitchen staples and place your first order today.",
                    List.of(action("Browse Categories", "/user/categories")),
                    List.of()
            );
        }
        Order latest = recent.get(0);
        return buildReply(
                "Your latest order:\n" + formatOrderSummary(latest),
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

    private ChatResponse handleWalletIntent(User user, boolean loggedIn) {
        if (!loggedIn) {
            return buildReply(
                    "Please **Sign In** to view your RAJBHOG Wallet balance, refunds, and expiring bonus credits.",
                    List.of(action("Sign In Now", "/login")),
                    List.of()
            );
        }
        BigDecimal balance = walletService.getWalletBalance(user);
        return buildReply(
                "Your current **RAJBHOG Wallet** balance is **₹" + (balance != null ? balance : BigDecimal.ZERO) + "**.\n"
                        + "You can apply your wallet balance at checkout anytime!",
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
