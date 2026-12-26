package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.request.CreatePaymentRequest;
import com.rajbhog.dto.request.InitiateRazorpayRequest;
import com.rajbhog.dto.request.VerifyAndPlaceOrderRequest;
import com.rajbhog.dto.response.OrderEmailDto;
import com.rajbhog.dto.response.PaymentResponse;
import com.rajbhog.dto.response.PlaceOrderResponse;
import com.rajbhog.dto.response.RazorpayInitiateResponse;
import com.rajbhog.entity.Cart;
import com.rajbhog.entity.CartItem;
import com.rajbhog.entity.Coupon;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.OrderItem;
import com.rajbhog.entity.Payment;
import com.rajbhog.entity.ProductVariant;
import com.rajbhog.entity.User;
import com.rajbhog.entity.UserAddress;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentMethod;
import com.rajbhog.enums.PaymentStatus;
import com.rajbhog.enums.Role;
import com.rajbhog.exception.OrderException;
import com.rajbhog.repository.CartItemRepository;
import com.rajbhog.repository.CartRepository;
import com.rajbhog.repository.OrderItemRepository;
import com.rajbhog.repository.OrderRepository;
import com.rajbhog.repository.PaymentRepository;
import com.rajbhog.repository.UserAddressRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.CouponService;
import com.rajbhog.service.DeliveryRadiusService;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.OrderService;
import com.rajbhog.dto.response.StoreSettingResponse;
import com.rajbhog.service.PaymentService;
import com.rajbhog.service.StoreSettingService;
import com.rajbhog.service.WalletService;
import com.razorpay.RazorpayClient;
import com.razorpay.Utils;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserAddressRepository userAddressRepository;
    private final DeliveryRadiusService deliveryRadiusService;
    private final CouponService couponService;
    private final WalletService walletService;
    private final OrderService orderService;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final StoreSettingService storeSettingService;
    private final RazorpayClient razorpayClient;
    
    @Value("${razorpay.key-secret}")
    private String razorpaySecret;


    // ---------------- PHASE 1 ----------------

    @Override
    public PaymentResponse createPayment(String orderNumber, CreatePaymentRequest request) {
        StoreSettingResponse settings = storeSettingService.getAdminSettings();
        if (settings.isMaintenanceMode()) {
            throw new OrderException("Store is currently in maintenance mode. Orders cannot be processed right now.");
        }
        if (!storeSettingService.isServiceOpenNow(settings)) {
            throw new OrderException("Orders are accepted only between "
                    + storeSettingService.formatServiceHoursLabel(settings)
                    + ". Please place your order during service hours.");
        }
        if (request.getPaymentMethod() == PaymentMethod.COD && !settings.isEnableCod()) {
            throw new OrderException("Cash on Delivery (COD) is currently disabled.");
        }
        if (request.getPaymentMethod() != PaymentMethod.COD
                && request.getPaymentMethod() != PaymentMethod.WALLET
                && !settings.isEnableOnline()) {
            throw new OrderException("Online payments are currently disabled.");
        }

        User user = getCurrentUser();

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        if (!order.getUser().getId().equals(user.getId())) {
            throw new OrderException("Access denied");
        }

        if (paymentRepository.existsByOrder(order)) {
            throw new OrderException("Payment already exists");
        }
        // Legacy safeguard: keep order PLACED until payment is actually verified
        order.setOrderStatus(OrderStatus.PLACED);
        order.setPaymentMethod(request.getPaymentMethod());
        orderRepository.save(order);
        Payment payment = paymentRepository.save(
                Payment.builder()
                        .order(order)
                        .paymentMethod(request.getPaymentMethod())
                        .paymentStatus(PaymentStatus.PENDING)
                        .amount(order.getFinalAmount())
                        .build()
        );
        
     // 🔥 FORCE LOAD ITEMS
        order.getItems().size();
     // 🔥 SEND EMAIL FOR COD
        if (request.getPaymentMethod() == PaymentMethod.COD) {

            // ✅ BUILD DTO
            OrderEmailDto dto = OrderEmailDto.builder()
                    .orderNumber(order.getOrderNumber())
                    .customerName(order.getUser().getFullName())
                    .customerEmail(order.getUser().getEmail())
                    .transactionId("N/A")
                    .address(order.getDeliveryAddress())
                    .total(order.getFinalAmount())
                    .subtotal(order.getTotalAmount())
                    .delivery(order.getDeliveryCharge())
                    .discount(order.getDiscount())
                    .paymentMethod(order.getPaymentMethod()) 
                    .paymentStatus(order.getPaymentStatus())
                    .orderStatus(order.getOrderStatus())
                    .items(order.getItems().stream().map(i ->
                            OrderEmailDto.Item.builder()
                                    .name(i.getProductVariant().getProduct().getName())
                                    .unit(i.getUnit())
                                    .quantity(i.getQuantity())
                                    .price(i.getTotalPrice())
                                    .build()
                    ).toList())
                    .build();

            // ✅ SEND EMAIL
            emailService.sendOrderPlacedEmail(dto);

       
        }

        return map(payment);
    }

    @Override
    public PaymentResponse getPaymentByOrder(String orderNumber) {

        User user = getCurrentUser();

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        if (!order.getUser().getId().equals(user.getId())) {
            throw new OrderException("Access denied");
        }

        Payment payment = paymentRepository.findByOrder(order)
                .orElseThrow(() -> new OrderException("Payment not found"));

        return map(payment);
    }

    @Override
    public void markPaymentAsPaid(String orderNumber) {

        User admin = getCurrentUser();
        if (admin.getRole() != Role.ADMIN) {
            throw new OrderException("Admin only");
        }

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        Payment payment = paymentRepository.findByOrder(order)
                .orElseThrow(() -> new OrderException("Payment not found"));

        if (order.getOrderStatus() == OrderStatus.CANCELLED) {
            throw new OrderException("Cannot mark a cancelled order as PAID.");
        }
        if (payment.getPaymentStatus() == PaymentStatus.REFUNDED) {
            throw new OrderException("Refunded payment cannot be marked as PAID.");
        }

        payment.setPaymentStatus(PaymentStatus.PAID);
        order.setPaymentStatus(PaymentStatus.PAID);
        if (order.getOrderStatus() == OrderStatus.PLACED) {
            order.setOrderStatus(OrderStatus.CONFIRMED);
        }
        paymentRepository.save(payment);
        orderRepository.save(order);
        if (order.getCoupon() != null) {
            couponService.recordCouponUsage(order.getUser(), order.getCoupon());
        }
    }

    // ---------------- PHASE 2 ----------------

    @Override
    public PaymentResponse createRazorpayOrder(String orderNumber) {

        User user = getCurrentUser();

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new OrderException("Order not found"));

        if (!order.getUser().getId().equals(user.getId())) {
            throw new OrderException("Access denied");
        }

        Payment payment = paymentRepository.findByOrder(order)
                .orElseThrow(() -> new OrderException("Payment not created"));

        try {
            JSONObject options = new JSONObject();
            options.put("amount", payment.getAmount().multiply(BigDecimal.valueOf(100)).longValue());
            options.put("currency", "INR");
            options.put("receipt", order.getOrderNumber());

            com.razorpay.Order rpOrder = razorpayClient.orders.create(options);

            payment.setGatewayOrderId(rpOrder.get("id"));
            return map(payment);

        } catch (Exception e) {
            e.printStackTrace(); // 🔥 ADD THIS

            throw new OrderException("Razorpay order creation failed");
        }
    }


@Override
public void verifyRazorpayPayment(
        String razorpayOrderId,
        String razorpayPaymentId,
        String razorpaySignature) {

    try {
        // 🔐 Prepare payload
        JSONObject options = new JSONObject();
        options.put("razorpay_order_id", razorpayOrderId);
        options.put("razorpay_payment_id", razorpayPaymentId);
        options.put("razorpay_signature", razorpaySignature);

        // ✅ OFFICIAL verification
        boolean isValid = Utils.verifyPaymentSignature(options, razorpaySecret);

        if (!isValid) {
            throw new OrderException("Invalid Razorpay signature");
        }

        Payment payment = paymentRepository
                .findByGatewayOrderId(razorpayOrderId)
                .orElseThrow(() -> new OrderException("Payment not found"));
        

        payment.setPaymentStatus(PaymentStatus.PAID);
        payment.setTransactionId(razorpayPaymentId);
        
     
        
        Order order = payment.getOrder();
        order.setPaymentStatus(PaymentStatus.PAID); // if you have this field
        order.setOrderStatus(OrderStatus.CONFIRMED);
        
        order.setPaymentMethod(payment.getPaymentMethod());
     // 🔥 FORCE LOAD ITEMS (VERY IMPORTANT)
        order.getItems().size();
        // 🔥 SEND EMAIL AFTER SUCCESS
        OrderEmailDto dto = OrderEmailDto.builder()
                .orderNumber(order.getOrderNumber())
                .customerName(order.getUser().getFullName())
                .customerEmail(order.getUser().getEmail())
                .transactionId(payment.getTransactionId())
                .address(order.getDeliveryAddress())
                .total(order.getFinalAmount())
                .subtotal(order.getTotalAmount())
                .delivery(order.getDeliveryCharge())
                .discount(order.getDiscount())
                .paymentMethod(order.getPaymentMethod())
                .paymentStatus(order.getPaymentStatus())
                .orderStatus(order.getOrderStatus()) 

                .items(order.getItems().stream().map(i ->
                        OrderEmailDto.Item.builder()
                                .name(i.getProductVariant().getProduct().getName())
                                .unit(i.getUnit())
                                .quantity(i.getQuantity())
                                .price(i.getTotalPrice())
                                .build()
                ).toList())
                .build();

        emailService.sendOrderPlacedEmail(dto);
        
        paymentRepository.save(payment);
        orderRepository.save(order);
        
        if (order.getCoupon() != null) {
            couponService.recordCouponUsage(order.getUser(), order.getCoupon());
        }

    } catch (Exception e) {
    	e.printStackTrace();
        throw new OrderException("Payment verification failed");
    }
}

    // ---------------- PHASE 3 (PAYMENT-FIRST ONLINE CHECKOUT) ----------------

    @Override
    @Transactional(readOnly = true)
    public RazorpayInitiateResponse initiateRazorpayCheckout(InitiateRazorpayRequest request) {
        StoreSettingResponse settings = storeSettingService.getAdminSettings();
        if (settings.isMaintenanceMode()) {
            throw new OrderException("Store is currently in maintenance mode. New orders are temporarily paused.");
        }
        if (!storeSettingService.isServiceOpenNow(settings)) {
            throw new OrderException("Orders are accepted only between "
                    + storeSettingService.formatServiceHoursLabel(settings)
                    + ". Please place your order during service hours.");
        }
        if (!settings.isEnableOnline()) {
            throw new OrderException("Online payments are currently disabled. Please choose Cash on Delivery.");
        }
        if (request.getPaymentMethod() == null
                || request.getPaymentMethod() == PaymentMethod.COD
                || request.getPaymentMethod() == PaymentMethod.WALLET) {
            throw new OrderException("Online payment method is required");
        }

        User user = getCurrentUser();

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new OrderException("Your cart is empty"));

        List<CartItem> cartItems = cartItemRepository.findByCart(cart);
        if (cartItems.isEmpty()) {
            throw new OrderException("Your cart is empty");
        }

        UserAddress address = userAddressRepository
                .findByUserAndIsDefaultTrue(user)
                .orElseThrow(() -> new OrderException("No default address found"));

        deliveryRadiusService.validateDeliveryAddress(address);

        for (CartItem ci : cartItems) {
            ProductVariant v = ci.getVariant();
            if (!Boolean.TRUE.equals(v.getIsActive())) {
                throw new OrderException("Product variant unavailable: " + v.getProduct().getName());
            }
            if (v.getStock() < ci.getQuantity()) {
                throw new OrderException(
                        "Insufficient stock for " + v.getProduct().getName() + " (" + v.getUnit() + ")");
            }
        }

        BigDecimal totalAmount = cartItems.stream()
                .map(ci -> ci.getVariant().getPrice().multiply(BigDecimal.valueOf(ci.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal deliveryCharge = BigDecimal.ZERO;
        BigDecimal discount = BigDecimal.ZERO;

        if (request.getCouponCode() != null && !request.getCouponCode().isBlank()) {
            Coupon coupon = couponService.validateCoupon(request.getCouponCode().trim(), totalAmount, user);
            discount = couponService.calculateDiscount(coupon, totalAmount);
            if (discount.compareTo(totalAmount) > 0) {
                discount = totalAmount;
            }
        }

        BigDecimal finalAmount = totalAmount.add(deliveryCharge).subtract(discount).max(BigDecimal.ZERO);

        if (Boolean.TRUE.equals(request.getUseWallet())) {
            BigDecimal walletBalance = walletService.getWalletBalance(user);
            if (walletBalance != null && walletBalance.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal walletDeduct = walletBalance.min(finalAmount);
                finalAmount = finalAmount.subtract(walletDeduct);
            }
        }

        if (finalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            return RazorpayInitiateResponse.builder()
                    .walletCovered(true)
                    .payableAmount(BigDecimal.ZERO)
                    .amount(0L)
                    .currency("INR")
                    .paymentMethod(PaymentMethod.WALLET)
                    .build();
        }

        long amountPaise = finalAmount
                .multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .longValue();

        try {
            JSONObject options = new JSONObject();
            options.put("amount", amountPaise);
            options.put("currency", "INR");
            options.put("receipt", "RBCHK" + System.currentTimeMillis());

            com.razorpay.Order rpOrder = razorpayClient.orders.create(options);

            return RazorpayInitiateResponse.builder()
                    .gatewayOrderId(rpOrder.get("id"))
                    .amount(amountPaise)
                    .currency("INR")
                    .payableAmount(finalAmount)
                    .walletCovered(false)
                    .paymentMethod(request.getPaymentMethod())
                    .build();
        } catch (Exception e) {
            e.printStackTrace();
            throw new OrderException("Unable to initiate online payment right now. Please try again.");
        }
    }

    @Override
    public PlaceOrderResponse verifyAndPlaceOrder(VerifyAndPlaceOrderRequest request) {
        StoreSettingResponse settings = storeSettingService.getAdminSettings();
        if (settings.isMaintenanceMode()) {
            throw new OrderException("Store is currently in maintenance mode. New orders are temporarily paused.");
        }
        if (!storeSettingService.isServiceOpenNow(settings)) {
            throw new OrderException("Orders are accepted only between "
                    + storeSettingService.formatServiceHoursLabel(settings)
                    + ". Please place your order during service hours.");
        }
        if (!settings.isEnableOnline()) {
            throw new OrderException("Online payments are currently disabled.");
        }
        if (request.getPaymentMethod() == null
                || request.getPaymentMethod() == PaymentMethod.COD
                || request.getPaymentMethod() == PaymentMethod.WALLET) {
            throw new OrderException("Invalid online payment method");
        }

        User user = getCurrentUser();

        // 1. Verify Razorpay signature BEFORE touching orders, stock, cart, or wallet
        boolean isValid;
        try {
            JSONObject options = new JSONObject();
            options.put("razorpay_order_id", request.getRazorpayOrderId());
            options.put("razorpay_payment_id", request.getRazorpayPaymentId());
            options.put("razorpay_signature", request.getRazorpaySignature());
            isValid = Utils.verifyPaymentSignature(options, razorpaySecret);
        } catch (Exception e) {
            throw new OrderException("Payment signature verification failed. Your order was not placed.");
        }

        if (!isValid) {
            throw new OrderException("Invalid payment verification. Your order was not placed.");
        }

        // 2. Idempotency safeguard against duplicate callbacks
        Payment existing = paymentRepository.findByGatewayOrderId(request.getRazorpayOrderId()).orElse(null);
        if (existing != null) {
            Order existingOrder = existing.getOrder();
            if (!existingOrder.getUser().getId().equals(user.getId())) {
                throw new OrderException("Access denied");
            }
            return PlaceOrderResponse.builder()
                    .orderNumber(existingOrder.getOrderNumber())
                    .totalAmount(existingOrder.getTotalAmount())
                    .deliveryCharge(existingOrder.getDeliveryCharge())
                    .discount(existingOrder.getDiscount())
                    .couponCode(existingOrder.getCoupon() != null ? existingOrder.getCoupon().getCode() : null)
                    .finalAmount(existingOrder.getFinalAmount())
                    .orderStatus(existingOrder.getOrderStatus())
                    .paymentStatus(existingOrder.getPaymentStatus())
                    .build();
        }

        // 3. Create the order ONLY after payment is verified
        String couponCode = (request.getCouponCode() != null && !request.getCouponCode().isBlank())
                ? request.getCouponCode().trim()
                : null;
        PlaceOrderResponse placed = orderService.placeOrder(
                couponCode,
                Boolean.TRUE.equals(request.getUseWallet()),
                true);

        Order order = orderRepository.findByOrderNumber(placed.getOrderNumber())
                .orElseThrow(() -> new OrderException("Order creation failed after payment"));

        // 4. Verify Razorpay paid amount matches exact server-computed payable amount
        long expectedPaise = order.getFinalAmount()
                .multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .longValue();
        try {
            com.razorpay.Order rpOrder = razorpayClient.orders.fetch(request.getRazorpayOrderId());
            long paidPaise = ((Number) rpOrder.get("amount")).longValue();
            if (paidPaise != expectedPaise) {
                throw new OrderException("Payment amount mismatch. Order was not placed.");
            }
        } catch (OrderException oe) {
            throw oe;
        } catch (Exception e) {
            throw new OrderException("Could not confirm payment amount with Razorpay. Please contact support.");
        }

        // 5. Mark order PAID + CONFIRMED and record Payment
        order.setPaymentMethod(request.getPaymentMethod());
        order.setPaymentStatus(PaymentStatus.PAID);
        order.setOrderStatus(OrderStatus.CONFIRMED);
        orderRepository.save(order);

        paymentRepository.save(
                Payment.builder()
                        .order(order)
                        .paymentMethod(request.getPaymentMethod())
                        .paymentStatus(PaymentStatus.PAID)
                        .amount(order.getFinalAmount())
                        .gatewayOrderId(request.getRazorpayOrderId())
                        .transactionId(request.getRazorpayPaymentId())
                        .build()
        );

        if (order.getCoupon() != null) {
            couponService.recordCouponUsage(order.getUser(), order.getCoupon());
        }

        // 6. Send Order Confirmed email + PDF invoice with freshly persisted items
        List<OrderItem> persistedItems = orderItemRepository.findByOrder(order);
        OrderEmailDto dto = OrderEmailDto.builder()
                .orderNumber(order.getOrderNumber())
                .customerName(order.getUser().getFullName())
                .customerEmail(order.getUser().getEmail())
                .transactionId(request.getRazorpayPaymentId())
                .address(order.getDeliveryAddress())
                .total(order.getFinalAmount())
                .subtotal(order.getTotalAmount())
                .delivery(order.getDeliveryCharge())
                .discount(order.getDiscount())
                .paymentMethod(order.getPaymentMethod())
                .paymentStatus(order.getPaymentStatus())
                .orderStatus(order.getOrderStatus())
                .items(persistedItems.stream().map(i ->
                        OrderEmailDto.Item.builder()
                                .name(i.getProductName())
                                .unit(i.getUnit())
                                .quantity(i.getQuantity())
                                .price(i.getTotalPrice())
                                .build()
                ).toList())
                .build();

        emailService.sendOrderPlacedEmail(dto);

        return PlaceOrderResponse.builder()
                .orderNumber(order.getOrderNumber())
                .totalAmount(placed.getTotalAmount())
                .deliveryCharge(placed.getDeliveryCharge())
                .discount(placed.getDiscount())
                .couponCode(placed.getCouponCode())
                .walletUsed(placed.getWalletUsed())
                .remainingWalletBalance(placed.getRemainingWalletBalance())
                .finalAmount(order.getFinalAmount())
                .orderStatus(OrderStatus.CONFIRMED)
                .paymentStatus(PaymentStatus.PAID)
                .build();
    }

    // ---------------- HELPERS ----------------

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new OrderException("User not found"));
    }

    private PaymentResponse map(Payment payment) {
        return PaymentResponse.builder()
                .orderNumber(payment.getOrder().getOrderNumber())
                .paymentMethod(payment.getPaymentMethod())
                .paymentStatus(payment.getPaymentStatus())
                .amount(payment.getAmount())
                .transactionId(payment.getTransactionId())
                .createdAt(payment.getCreatedAt())
                .gatewayOrderId(payment.getGatewayOrderId()) // 🔥 ADD THIS
                .build();
    }
}
