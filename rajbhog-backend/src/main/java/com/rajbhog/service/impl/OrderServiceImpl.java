package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.rajbhog.dto.response.DeliveryPartnerSummaryDto;
import com.rajbhog.dto.response.OrderEmailDto;
import com.rajbhog.dto.response.OrderItemResponse;
import com.rajbhog.dto.response.OrderResponse;
import com.rajbhog.dto.response.PlaceOrderResponse;
import com.rajbhog.entity.Cart;
import com.rajbhog.entity.CartItem;
import com.rajbhog.entity.Coupon;
import com.rajbhog.entity.Order;
import com.rajbhog.entity.OrderItem;
import com.rajbhog.entity.Payment;
import com.rajbhog.entity.ProductVariant;
import com.rajbhog.entity.User;
import com.rajbhog.entity.UserAddress;
import com.rajbhog.entity.UserPhone;
import com.rajbhog.dto.response.StoreSettingResponse;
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
import com.rajbhog.repository.ProductVariantRepository;
import com.rajbhog.repository.ReviewRepository;
import com.rajbhog.repository.UserAddressRepository;
import com.rajbhog.repository.UserPhoneRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.CouponService;
import com.rajbhog.service.DeliveryRadiusService;
import com.rajbhog.service.EmailService;
import com.rajbhog.service.NotificationService;
import com.rajbhog.service.OrderService;
import com.rajbhog.service.StoreSettingService;
import com.rajbhog.service.WalletService;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class OrderServiceImpl implements OrderService {

	private final UserRepository userRepository;
	private final CartRepository cartRepository;
	private final CartItemRepository cartItemRepository;
	private final UserAddressRepository userAddressRepository;
	private final OrderRepository orderRepository;
	private final OrderItemRepository orderItemRepository;
	private final DeliveryRadiusService deliveryRadiusService;
	private final CouponService couponService;
	private final EmailService emailService;
	private final WalletService walletService;
	private final PaymentRepository paymentRepository;
	private final NotificationService notificationService;
	private final StoreSettingService storeSettingService;
	
	private final ProductVariantRepository productVariantRepository;
	private final ReviewRepository reviewRepository;
	private final UserPhoneRepository userPhoneRepository;

	private static final BigDecimal CANCEL_PERCENT_CONFIRMED = BigDecimal.valueOf(0.10); // 10%

	@Override
	public PlaceOrderResponse placeOrder(String couponCode, boolean useWallet) {
		return placeOrder(couponCode, useWallet, false);
	}

	@Override
	public PlaceOrderResponse placeOrder(String couponCode, boolean useWallet, boolean isOnlineVerified) {
		StoreSettingResponse settings = storeSettingService.getAdminSettings();
		if (settings.isMaintenanceMode()) {
			throw new OrderException("Store is currently in maintenance mode. New orders are temporarily paused.");
		}
		if (!storeSettingService.isServiceOpenNow(settings)) {
			throw new OrderException("Orders are accepted only between "
					+ storeSettingService.formatServiceHoursLabel(settings)
					+ ". Please place your order during service hours.");
		}
		
		BigDecimal walletUsed = BigDecimal.ZERO;

	    User user = getCurrentUser();

	    Cart cart = cartRepository.findByUser(user)
	            .orElseGet(() ->
	                    cartRepository.save(Cart.builder().user(user).build())
	            );

	    List<CartItem> cartItems = cartItemRepository.findByCart(cart);
	    if (cartItems.isEmpty()) {
	        throw new OrderException("Cart is empty");
	    }

	    UserAddress address = userAddressRepository
	            .findByUserAndIsDefaultTrue(user)
	            .orElseThrow(() -> new OrderException("No default address found"));

	    deliveryRadiusService.validateDeliveryAddress(address);

	    // 🔴 STOCK + ACTIVE VALIDATION
	    for (CartItem ci : cartItems) {
	        ProductVariant v = ci.getVariant();

	        if (!v.getIsActive()) {
	            throw new OrderException("Product variant unavailable");
	        }

	        if (v.getStock() < ci.getQuantity()) {
	            throw new OrderException(
	                "Insufficient stock for " +
	                v.getProduct().getName() + " (" + v.getUnit() + ")"
	            );
	        }
	    }

	    BigDecimal totalAmount = cartItems.stream()
	            .map(ci -> ci.getVariant().getPrice()
	                    .multiply(BigDecimal.valueOf(ci.getQuantity())))
	            .reduce(BigDecimal.ZERO, BigDecimal::add);

	    BigDecimal deliveryCharge = BigDecimal.ZERO;

	    Coupon coupon = null;
	    BigDecimal discount = BigDecimal.ZERO;

	    if (couponCode != null && !couponCode.isBlank()) {
	        coupon = couponService.validateCoupon(couponCode, totalAmount, user);

	        discount = couponService.calculateDiscount(coupon, totalAmount);

	        // ✅ CAP discount
	        if (discount.compareTo(totalAmount) > 0) {
	            discount = totalAmount;
	        }
	    }


	    BigDecimal finalAmount =
	            totalAmount.add(deliveryCharge).subtract(discount).max(BigDecimal.ZERO);

	    if (!isOnlineVerified && !settings.isEnableCod()) {
	        BigDecimal payableAfterWallet = finalAmount;
	        if (useWallet) {
	            BigDecimal walletBalance = walletService.getWalletBalance(user);
	            if (walletBalance != null && walletBalance.compareTo(BigDecimal.ZERO) > 0) {
	                payableAfterWallet = finalAmount.subtract(walletBalance).max(BigDecimal.ZERO);
	            }
	        }
	        if (payableAfterWallet.compareTo(BigDecimal.ZERO) > 0) {
	            throw new OrderException("Cash on Delivery (COD) is currently disabled. Please pay online or use your wallet balance.");
	        }
	    }
	    
	 // ===============================
	 // 💰 WALLET LOGIC
	 // ===============================
	    if (useWallet) {

	        BigDecimal walletBalance = walletService.getWalletBalance(user);

	        if (walletBalance.compareTo(BigDecimal.ZERO) > 0) {

	            if (walletBalance.compareTo(finalAmount) >= 0) {
	                // FULL WALLET

	                walletUsed = finalAmount;

	                walletService.debitWallet(user, finalAmount);

	                finalAmount = BigDecimal.ZERO;

	            } else {
	                // PARTIAL WALLET

	                walletUsed = walletBalance;

	                walletService.debitWallet(user, walletBalance);

	                finalAmount = finalAmount.subtract(walletBalance);
	            }
	        }
	    }

	    Order order = orderRepository.save(
	            Order.builder()
	                    .orderNumber(generateOrderNumber())
	                    .user(user)
	                    .coupon(coupon)
	                    .totalAmount(totalAmount)
	                    .deliveryCharge(deliveryCharge)
	                    .discount(discount)
	                    .finalAmount(finalAmount)
	                    .cancellationCharge(BigDecimal.ZERO) // ✅ FIX
	                    .refundAmount(BigDecimal.ZERO)       // ✅ FIX
	                    .walletUsed(walletUsed)
	                    .paymentMethod(
	                    	    finalAmount.compareTo(BigDecimal.ZERO) == 0
	                    	        ? PaymentMethod.WALLET
	                    	        : PaymentMethod.COD   // default for now
	                    	)
	                    .paymentStatus(
	                    	    finalAmount.compareTo(BigDecimal.ZERO) == 0
	                    	        ? PaymentStatus.PAID
	                    	        : PaymentStatus.PENDING
	                    	)
	                    	.orderStatus(
	                    	    finalAmount.compareTo(BigDecimal.ZERO) == 0
	                    	        ? OrderStatus.CONFIRMED
	                    	        : OrderStatus.PLACED
	                    	)
	                    .deliveryAddress(formatAddress(address))
	                    .build()
	    );


	    List<OrderItem> orderItems = cartItems.stream().map(ci -> {
	        ProductVariant v = ci.getVariant();
	        BigDecimal price = v.getPrice();
	        int qty = ci.getQuantity();

	        return OrderItem.builder()
	                .order(order)
	                .productVariant(v)
	                .productName(v.getProduct().getName())
	                .unit(v.getUnit())
	                .price(price)
	                .quantity(qty)
	                .totalPrice(price.multiply(BigDecimal.valueOf(qty)))
	                .build();
	    }).toList();

	    orderItemRepository.saveAll(orderItems);

	    // 🔴 STOCK DEDUCTION
	    for (CartItem ci : cartItems) {
	        ProductVariant v = ci.getVariant();
	        v.setStock(v.getStock() - ci.getQuantity());
	    }
	    productVariantRepository.saveAll(
	    	    cartItems.stream()
	    	        .map(CartItem::getVariant)
	    	        .toList()
	    	);


	    // Record coupon usage immediately for COD / full-wallet orders (online orders record in verifyAndPlaceOrder)
	    if (coupon != null && !isOnlineVerified) {
	        couponService.recordCouponUsage(user, coupon);
	    }

	    cartItemRepository.deleteAll(cartItems);
	 // 🔥 HANDLE FULL WALLET PAYMENT (NO ONLINE PAYMENT NEEDED)
	    if (finalAmount.compareTo(BigDecimal.ZERO) == 0) {
	        paymentRepository.save(
	            Payment.builder()
	                .order(order)
	                .amount(BigDecimal.ZERO)
	                .paymentStatus(PaymentStatus.PAID)
	                .paymentMethod(PaymentMethod.WALLET) // 🔥 add this enum
	                .transactionId("WALLET-" + order.getOrderNumber())
	                .build()
	        );
	        
	        order.setPaymentStatus(PaymentStatus.PAID);
	    }
	    BigDecimal remainingWallet = walletService.getWalletBalance(user);

	    // 🔔 Real-time notifications (safe non-blocking)
	    notificationService.notifyUser(
	            user.getEmail(),
	            Role.CUSTOMER,
	            "ORDER_PLACED",
	            "Order Placed · #" + order.getOrderNumber(),
	            "Your order of ₹" + finalAmount + " has been placed successfully.",
	            "/user/orders/" + order.getOrderNumber()
	    );
	    if (settings.isNotifyOrders()) {
	        notificationService.notifyAdmins(
	                "ORDER_PLACED",
	                "New Order · #" + order.getOrderNumber(),
	                user.getEmail() + " placed an order worth ₹" + finalAmount + ".",
	                "/admin/orders"
	        );
	    }
	    int threshold = settings.getLowStockThreshold() != null ? settings.getLowStockThreshold() : 5;
	    for (CartItem ci : cartItems) {
	        ProductVariant v = ci.getVariant();
	        if (v.getStock() <= threshold) {
	            notificationService.notifyAdmins(
	                    "LOW_STOCK",
	                    "Low Stock · " + v.getProduct().getName(),
	                    v.getProduct().getName() + " (" + v.getUnit() + ") has only " + v.getStock() + " left.",
	                    "/admin/products"
	            );
	        }
	    }

	    return PlaceOrderResponse.builder()
	            .orderNumber(order.getOrderNumber())
	            .totalAmount(totalAmount)
	            .deliveryCharge(deliveryCharge)
	            .discount(discount) // ✅
	            .couponCode(coupon != null ? coupon.getCode() : null) // ✅
	            .walletUsed(walletUsed)
            	.remainingWalletBalance(remainingWallet)
	            .finalAmount(finalAmount)
	            .orderStatus(order.getOrderStatus())
	            .paymentStatus(order.getPaymentStatus())
	            .build();
	}


	@Override
	public void cancelOrder(String orderNumber) {

		User user = getCurrentUser();

		Order order = orderRepository.findByOrderNumber(orderNumber)
				.orElseThrow(() -> new OrderException("Order not found"));

		if (!order.getUser().getId().equals(user.getId())) {
			throw new OrderException("You cannot cancel this order");
		}

		if (order.getOrderStatus() == OrderStatus.CANCELLED) {
			throw new OrderException("Order already cancelled");
		}

		if (order.getOrderStatus() == OrderStatus.PACKED || order.getOrderStatus() == OrderStatus.OUT_FOR_DELIVERY
				|| order.getOrderStatus() == OrderStatus.DELIVERED) {

			throw new OrderException("Order cannot be cancelled now");
		}

		BigDecimal walletUsed = resolveWalletUsed(order);
		BigDecimal cancellationCharge = BigDecimal.ZERO;

		if (order.getOrderStatus() == OrderStatus.CONFIRMED) {
			BigDecimal chargeableBase = order.getFinalAmount().add(walletUsed);
			cancellationCharge = chargeableBase.multiply(CANCEL_PERCENT_CONFIRMED);
		}

		BigDecimal paidGatewayAmount = order.getPaymentStatus() == PaymentStatus.PAID && order.getFinalAmount() != null
				? order.getFinalAmount()
				: BigDecimal.ZERO;
		BigDecimal refundAmount = paidGatewayAmount.add(walletUsed).subtract(cancellationCharge).max(BigDecimal.ZERO);

		order.setOrderStatus(OrderStatus.CANCELLED);
		order.setCancellationCharge(cancellationCharge);
		order.setRefundAmount(refundAmount);

		if (refundAmount.compareTo(BigDecimal.ZERO) > 0 && (order.getPaymentStatus() == PaymentStatus.PAID || walletUsed.compareTo(BigDecimal.ZERO) > 0)) {

		    BigDecimal cleanRefund = refundAmount.setScale(2, RoundingMode.HALF_UP);
		    walletService.creditWallet(
		        order.getUser(),
		        cleanRefund,
		        "CANCEL_REFUND_" + order.getOrderNumber()
		    );

		    order.setRefundAmount(cleanRefund);
		    order.setPaymentStatus(PaymentStatus.REFUNDED);
		    paymentRepository.findByOrder(order).ifPresent(payment -> {
		        payment.setPaymentStatus(PaymentStatus.REFUNDED);
		        paymentRepository.save(payment);
		    });
		}

		orderRepository.save(order);

		BigDecimal formattedRefund = refundAmount.setScale(2, RoundingMode.HALF_UP);
		notificationService.notifyUser(
				order.getUser().getEmail(),
				Role.CUSTOMER,
				"ORDER_STATUS",
				"Order Cancelled · #" + order.getOrderNumber(),
				"Your order has been cancelled." + (formattedRefund.compareTo(BigDecimal.ZERO) > 0 && order.getPaymentStatus() == PaymentStatus.REFUNDED ? " ₹" + formattedRefund.toPlainString() + " refunded to wallet." : ""),
				"/user/orders/" + order.getOrderNumber()
		);
		notificationService.notifyAdmins(
				"ORDER_STATUS",
				"Order Cancelled · #" + order.getOrderNumber(),
				order.getUser().getEmail() + " cancelled order #" + order.getOrderNumber() + ".",
				"/admin/orders"
		);
	}

	@Override
	public List<OrderResponse> getMyOrders() {

		User user = getCurrentUser();

		return orderRepository.findByUserOrderByCreatedAtDesc(user).stream().map(order -> map(order)).toList();
	}

	@Override
	public OrderResponse getOrderByOrderNumber(String orderNumber) {

		User user = getCurrentUser();

		Order order = orderRepository.findByOrderNumber(orderNumber)
				.orElseThrow(() -> new OrderException("Order not found"));

		if (!order.getUser().getId().equals(user.getId())) {
			throw new OrderException("Access denied");
		}

		return map(order);
	}
	
	@Override
	public void requestReturn(String orderNumber, String reason) {

	    User user = getCurrentUser();

	    Order order = orderRepository.findByOrderNumber(orderNumber)
	            .orElseThrow(() -> new OrderException("Order not found"));

	    if (!order.getUser().getId().equals(user.getId())) {
	        throw new OrderException("Access denied");
	    }

	    if (order.getOrderStatus() != OrderStatus.DELIVERED) {
	        throw new OrderException("Return is allowed only for delivered orders.");
	    }

	    if (order.getDeliveredAt() == null) {
	        throw new OrderException("Delivery timestamp is unavailable for this order.");
	    }

	    LocalDateTime windowEnd = order.getDeliveredAt().plusHours(24);
	    if (!windowEnd.isAfter(LocalDateTime.now())) {
	        throw new OrderException("The 24-hour return window for this order has expired.");
	    }

	    if (order.getOrderStatus() == OrderStatus.RETURN_REQUESTED) {
	        throw new OrderException("Return already requested");
	    }

	    order.setOrderStatus(OrderStatus.RETURN_REQUESTED);
	    order.setReturnReason(reason);
	    order.setReturnRequestedAt(LocalDateTime.now());

	    orderRepository.save(order);

	    StoreSettingResponse settings = storeSettingService.getAdminSettings();
	    notificationService.notifyUser(
	            user.getEmail(),
	            Role.CUSTOMER,
	            "RETURN_REQUESTED",
	            "Return Requested · #" + order.getOrderNumber(),
	            "Your return request is under review by our team.",
	            "/user/orders/" + order.getOrderNumber()
	    );
	    if (settings.isNotifyReturns()) {
	        notificationService.notifyAdmins(
	                "RETURN_REQUESTED",
	                "Return Request · #" + order.getOrderNumber(),
	                user.getEmail() + " requested a return: " + (reason != null ? reason : "No reason provided"),
	                "/admin/orders"
	        );
	    }
	}
	
	@Override
	public Order getByOrderNumber(String orderNumber) {

	    User user = getCurrentUser();

	    Order order = orderRepository.findByOrderNumber(orderNumber)
	            .orElseThrow(() -> new OrderException("Order not found"));

	    if (!order.getUser().getId().equals(user.getId())) {
	        throw new OrderException("Access denied");
	    }

	    return order;
	}

	@Override
	public OrderEmailDto getInvoiceEmailDto(String orderNumber) {
	    Order order = getByOrderNumber(orderNumber);
	    Payment payment = paymentRepository.findByOrder(order).orElse(null);
	    String txnId = (payment != null && payment.getTransactionId() != null && !payment.getTransactionId().isBlank())
	            ? payment.getTransactionId()
	            : "N/A";
	    List<OrderItem> items = orderItemRepository.findByOrder(order);

	    return OrderEmailDto.builder()
	            .orderNumber(order.getOrderNumber())
	            .customerName(order.getUser().getFullName())
	            .customerEmail(order.getUser().getEmail())
	            .transactionId(txnId)
	            .address(order.getDeliveryAddress())
	            .total(order.getFinalAmount())
	            .subtotal(order.getTotalAmount())
	            .delivery(order.getDeliveryCharge())
	            .discount(order.getDiscount())
	            .paymentMethod(order.getPaymentMethod())
	            .paymentStatus(order.getPaymentStatus())
	            .orderStatus(order.getOrderStatus())
	            .items(items.stream().map(i ->
	                    OrderEmailDto.Item.builder()
	                            .name(i.getProductName())
	                            .unit(i.getUnit())
	                            .quantity(i.getQuantity())
	                            .price(i.getTotalPrice())
	                            .build()
	            ).toList())
	            .build();
	}

	@Override
	public OrderResponse rateDeliveryPartner(String orderNumber, Integer rating, String comment) {
		User user = getCurrentUser();
		Order order = orderRepository.findByOrderNumber(orderNumber)
				.orElseThrow(() -> new OrderException("Order not found"));

		if (!order.getUser().getId().equals(user.getId())) {
			throw new OrderException("Access denied");
		}
		if (order.getOrderStatus() != OrderStatus.DELIVERED && !order.getOrderStatus().name().startsWith("RETURN_")
				&& order.getOrderStatus() != OrderStatus.PICKUP_SCHEDULED
				&& order.getOrderStatus() != OrderStatus.RETURN_PICKED_UP
				&& order.getOrderStatus() != OrderStatus.QC_PASSED
				&& order.getOrderStatus() != OrderStatus.QC_FAILED) {
			throw new OrderException("You can rate the delivery partner after your order is delivered.");
		}
		if (order.getDeliveryBoy() == null) {
			throw new OrderException("No delivery partner is assigned to this order.");
		}
		if (rating == null || rating < 1 || rating > 5) {
			throw new OrderException("Please select a rating between 1 and 5 stars.");
		}

		order.setDeliveryRating(rating);
		order.setDeliveryRatingComment(
				comment != null && !comment.isBlank() ? comment.trim() : null
		);
		order.setDeliveryRatedAt(LocalDateTime.now());
		orderRepository.save(order);

		User rider = order.getDeliveryBoy();
		notificationService.notifyUser(
				rider.getEmail(),
				Role.DELIVERY_BOY,
				"DELIVERY_RATED",
				"New Rating · " + rating + "★ on #" + order.getOrderNumber(),
				comment != null && !comment.isBlank()
						? "Customer rated your delivery " + rating + "/5: \"" + comment.trim() + "\""
						: "Customer rated your delivery " + rating + " out of 5 stars!",
				"/delivery/earnings"
		);
		notificationService.broadcastEventToRole(
				Role.ADMIN,
				"live_sync",
				java.util.Map.of("type", "RIDER_UPDATED")
		);

		return map(order);
	}

	// ---------- helpers ----------

	private User getCurrentUser() {
		String email = SecurityContextHolder.getContext().getAuthentication().getName();

		return userRepository.findByEmail(email).orElseThrow(() -> new OrderException("User not found"));
	}

	private String generateOrderNumber() {
	    return "OD" + System.currentTimeMillis()
	           + (int)(Math.random() * 1000);
	}


	private String formatAddress(UserAddress a) {
		return a.getAddressLine1() + ", " + (a.getAddressLine2() != null ? a.getAddressLine2() + ", " : "")
				+ a.getCity() + ", " + a.getState() + " - " + a.getPincode();
	}

	private OrderResponse map(Order order) {

		List<OrderItem> items = orderItemRepository.findByOrder(order);
		
		Payment payment = paymentRepository.findByOrder(order).orElse(null);

		String txnId = null;
		if (payment != null) {
		    txnId = payment.getTransactionId();
		}

		LocalDateTime deliveredAt = order.getDeliveredAt();
		LocalDateTime returnWindowEndsAt = deliveredAt != null ? deliveredAt.plusHours(24) : null;
		boolean returnEligible = order.getOrderStatus() == OrderStatus.DELIVERED
				&& returnWindowEndsAt != null
				&& returnWindowEndsAt.isAfter(LocalDateTime.now());

		OrderStatus st = order.getOrderStatus();
		boolean showPartner = order.getDeliveryBoy() != null && (
				st == OrderStatus.OUT_FOR_DELIVERY
				|| st == OrderStatus.DELIVERED
				|| st == OrderStatus.RETURN_REQUESTED
				|| st == OrderStatus.RETURN_APPROVED
				|| st == OrderStatus.RETURN_REJECTED
				|| st == OrderStatus.PICKUP_SCHEDULED
				|| st == OrderStatus.RETURN_PICKED_UP
				|| st == OrderStatus.QC_PASSED
				|| st == OrderStatus.QC_FAILED
		);
		DeliveryPartnerSummaryDto partnerDto = null;
		if (showPartner) {
			User rider = order.getDeliveryBoy();
			String riderPhone = userPhoneRepository.findByUserAndIsPrimaryTrue(rider)
					.map(UserPhone::getPhoneNumber)
					.orElseGet(() -> userPhoneRepository.findByUser(rider).stream()
							.findFirst()
							.map(UserPhone::getPhoneNumber)
							.orElse(null));
			long completedCount = orderRepository.countByDeliveryBoyAndOrderStatus(rider, OrderStatus.DELIVERED);
			List<Order> riderOrders = orderRepository.findByDeliveryBoyOrderByCreatedAtDesc(rider);
			long ratingCount = 0;
			long ratingSum = 0;
			for (Order ro : riderOrders) {
				if (ro.getDeliveryRating() != null && ro.getDeliveryRating() >= 1 && ro.getDeliveryRating() <= 5) {
					ratingCount++;
					ratingSum += ro.getDeliveryRating();
				}
			}
			double avgRating = ratingCount > 0
					? Math.round(((double) ratingSum / ratingCount) * 10.0) / 10.0
					: 0.0;
			partnerDto = DeliveryPartnerSummaryDto.builder()
					.id(rider.getId())
					.fullName(rider.getFullName())
					.email(rider.getEmail())
					.phone(riderPhone)
					.onDuty(rider.isOnDutyNow())
					.vehicleType(rider.getVehicleType())
					.vehicleNumber(rider.getVehicleNumber())
					.completedDeliveries(completedCount)
					.averageRating(avgRating)
					.ratingCount(ratingCount)
					.currentLatitude(rider.getCurrentLatitude())
					.currentLongitude(rider.getCurrentLongitude())
					.lastLocationAt(rider.getLastLocationAt())
					.assignedAt(order.getAssignedAt())
					.build();
		}

		// Show 4-digit delivery OTP ONLY to owning customer while OUT_FOR_DELIVERY
		String otpToShow = order.getOrderStatus() == OrderStatus.OUT_FOR_DELIVERY
				? order.getDeliveryOtp()
				: null;

		return OrderResponse.builder().orderNumber(order.getOrderNumber()).totalAmount(order.getTotalAmount())
				.deliveryCharge(order.getDeliveryCharge()).finalAmount(order.getFinalAmount())
	            .discount(
	                order.getCoupon() != null
	                    ? order.getTotalAmount()
	                          .add(order.getDeliveryCharge())
	                          .subtract(order.getFinalAmount())
	                    : BigDecimal.ZERO
	            )
	            .couponCode(
	                order.getCoupon() != null
	                    ? order.getCoupon().getCode()
	                    : null
	            )
				.cancellationCharge(order.getCancellationCharge()).refundAmount(order.getRefundAmount())
				.orderStatus(order.getOrderStatus()).paymentStatus(order.getPaymentStatus())
				.paymentMethod(
					    order.getPaymentMethod() != null
					        ? order.getPaymentMethod().name()
					        : (order.getPaymentStatus() == PaymentStatus.PAID
					            ? "WALLET"
					            : "COD")
					)
			    .transactionId(txnId)
				.deliveryAddress(order.getDeliveryAddress())
				.returnReason(order.getReturnReason())
				.createdAt(order.getCreatedAt())
				.deliveredAt(deliveredAt)
				.returnWindowEndsAt(returnWindowEndsAt)
				.returnEligible(returnEligible)
				.pickupScheduledAt(order.getPickupScheduledAt())
				.qcCheckedAt(order.getQcCheckedAt())
				.qcNotes(order.getQcNotes())
				.qcCheckedBy(order.getQcCheckedBy())
				.deliveryOtp(otpToShow)
				.deliveryRating(order.getDeliveryRating())
				.deliveryRatingComment(order.getDeliveryRatingComment())
				.deliveryRatedAt(order.getDeliveryRatedAt())
				.deliveryPartner(partnerDto)
				.items(items.stream()
						.map(i -> {
							Long pid = (i.getProductVariant() != null && i.getProductVariant().getProduct() != null)
									? i.getProductVariant().getProduct().getId()
									: null;
							boolean isReviewed = reviewRepository.existsByOrderItemId(i.getId())
									|| (pid != null && reviewRepository.existsByUserIdAndProductVariantProductId(order.getUser().getId(), pid));
							return OrderItemResponse.builder()
									.id(i.getId())
									.productId(pid)
									.productName(i.getProductName())
									.unit(i.getUnit())
									.price(i.getPrice())
									.quantity(i.getQuantity())
									.totalPrice(i.getTotalPrice())
									.reviewed(isReviewed)
									.build();
						})
						.toList())
				.build();
	}

	private BigDecimal resolveWalletUsed(Order order) {
		if (order.getWalletUsed() != null && order.getWalletUsed().compareTo(BigDecimal.ZERO) > 0) {
			return order.getWalletUsed();
		}
		BigDecimal total = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
		BigDecimal delivery = order.getDeliveryCharge() != null ? order.getDeliveryCharge() : BigDecimal.ZERO;
		BigDecimal discount = order.getDiscount() != null ? order.getDiscount() : BigDecimal.ZERO;
		BigDecimal finalAmt = order.getFinalAmount() != null ? order.getFinalAmount() : BigDecimal.ZERO;
		return total.add(delivery).subtract(discount).subtract(finalAmt).max(BigDecimal.ZERO);
	}
}
