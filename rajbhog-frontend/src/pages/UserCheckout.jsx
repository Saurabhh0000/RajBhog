// src/pages/UserCheckout.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowLeft,
  BadgePercent,
  Building2,
  CheckCircle,
  ChevronRight,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  Package,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Truck,
  Wallet,
  X,
  Zap,
} from "lucide-react";

import { getMyAddresses } from "../api/user/addressApi";
import { loadExternalScript } from "../utils/loadScript";
import { getMyCart } from "../api/user/cartApi";
import { applyCoupon } from "../api/user/couponApi";
import { placeOrder } from "../api/user/orderApi";
import { createIdempotencyKey } from "../utils/idempotency";
import {
  createPayment,
  initiateRazorpayCheckout,
  verifyAndPlaceOrder,
} from "../api/user/paymentApi";
import { fetchWallet } from "../api/user/walletApi";
import axiosInstance from "../api/axiosInstance";
import PageLoader from "../components/PageLoader";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import {
  formatServiceHoursRange,
  isServiceOpenClient,
} from "../utils/serviceHours";
import "../styles/UserPortal.css";

const PAYMENT_OPTIONS = [
  {
    key: "COD",
    Icon: Truck,
    title: "Cash on Delivery",
    desc: "Pay when your order arrives",
  },
  {
    key: "UPI",
    Icon: Smartphone,
    title: "UPI",
    desc: "GPay, PhonePe, Paytm",
  },
  {
    key: "CARD",
    Icon: CreditCard,
    title: "Credit / Debit Card",
    desc: "Visa, MasterCard, RuPay",
  },
  {
    key: "NET_BANKING",
    Icon: Building2,
    title: "Net Banking",
    desc: "All major banks supported",
  },
];

export default function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [pageLoading, setPageLoading] = useState(true);
  const [cartItems, setCartItems] = useState([]);
  const [address, setAddress] = useState(null);
  const [coupon, setCoupon] = useState("");
  const [loading, setLoading] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [wallet, setWallet] = useState(null);
  const [useWallet, setUseWallet] = useState(false);
  const [storeSettings, setStoreSettings] = useState({
    enableCod: true,
    enableOnline: true,
    maintenanceMode: false,
    enforceServiceHours: true,
    serviceStartTime: "07:00",
    serviceEndTime: "21:30",
  });
  const [, setClockTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setClockTick((v) => v + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const serviceClosed = Boolean(
    storeSettings.enforceServiceHours !== false &&
      !isServiceOpenClient(storeSettings),
  );

  const loadData = useCallback(async () => {
    try {
      const [cartRes, addrRes, walletRes, settingsRes] = await Promise.all([
        getMyCart(),
        getMyAddresses(),
        fetchWallet(),
        axiosInstance.get("/api/settings/public").catch(() => ({ data: null })),
      ]);
      const items = cartRes.data || [];
      setCartItems(items);
      setWallet(walletRes.data);
      if (settingsRes?.data) {
        setStoreSettings((prev) => ({ ...prev, ...settingsRes.data }));
      }

      const defaultAddress = (addrRes.data || []).find((a) => a.isDefault);
      if (!defaultAddress) {
        toast.error("No default address found. Please add one in Settings.", {
          duration: 4000,
        });
        navigate("/user/settings");
        return;
      }
      setAddress(defaultAddress);
    } catch {
      toast.error("Couldn't load checkout. Please try again.", {
        duration: 3500,
      });
    } finally {
      setPageLoading(false);
    }
  }, [navigate]);

  useLiveUpdates(["SETTINGS_UPDATED"], (payload) => {
    if (payload) {
      setStoreSettings((prev) => ({ ...prev, ...payload }));
    }
  });

  useEffect(() => {
    loadData();
  }, [loadData]);

  const subtotal = cartItems.reduce((s, i) => s + Number(i.totalPrice), 0);
  const itemCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  const total = Math.max(subtotal - discount, 0);
  const walletBalance = wallet?.balance || 0;
  const walletUsed = useWallet ? Math.min(walletBalance, total) : 0;
  const finalPayable = total - walletUsed;
  const isFullyPaid = finalPayable === 0;

  const availablePaymentOptions = useMemo(
    () =>
      PAYMENT_OPTIONS.filter((opt) =>
        opt.key === "COD"
          ? storeSettings.enableCod !== false
          : storeSettings.enableOnline !== false,
      ),
    [storeSettings.enableCod, storeSettings.enableOnline],
  );

  useEffect(() => {
    if (isFullyPaid) {
      setPaymentMethod("WALLET");
      return;
    }
    const validKeys = availablePaymentOptions.map((o) => o.key);
    if (validKeys.length > 0 && !validKeys.includes(paymentMethod)) {
      setPaymentMethod(validKeys[0]);
    } else if (validKeys.length === 0 && paymentMethod !== "") {
      setPaymentMethod("");
    }
  }, [isFullyPaid, paymentMethod, availablePaymentOptions]);

  const handleApplyCouponAuto = useCallback(
    async (code) => {
      if (appliedCoupon === code) return;
      try {
        const res = await applyCoupon({ code, orderAmount: subtotal });
        setDiscount(Number(res.data.discount));
        setAppliedCoupon(res.data.code);
        setCoupon(res.data.code);
        toast.success(
          `"${res.data.code}" applied — you save ₹${res.data.discount}!`,
          { duration: 3000 },
        );
      } catch (e) {
        toast.error(
          e.response?.data?.message || "Coupon could not be applied.",
          { duration: 3500 },
        );
      }
    },
    [appliedCoupon, subtotal],
  );

  useEffect(() => {
    if (location.state?.couponCode && subtotal > 0) {
      handleApplyCouponAuto(location.state.couponCode);
    }
  }, [location.state, subtotal, handleApplyCouponAuto]);

  const handleApplyCoupon = async () => {
    const cleaned = coupon.trim().toUpperCase();
    if (!cleaned) {
      toast.error("Please enter a coupon code");
      return;
    }
    if (!/^[A-Z0-9_-]{3,32}$/.test(cleaned)) {
      toast.error("Enter a valid coupon code (letters, numbers, - or _)");
      return;
    }
    setApplyingCoupon(true);
    try {
      const res = await applyCoupon({
        code: cleaned,
        orderAmount: subtotal,
      });
      setDiscount(Number(res.data.discount));
      setAppliedCoupon(res.data.code);
      setCoupon(res.data.code);
      toast.success(
        `"${res.data.code}" applied — saving ₹${res.data.discount}!`,
        { duration: 3000 },
      );
    } catch (e) {
      setDiscount(0);
      setAppliedCoupon(null);
      toast.error(
        e.response?.data?.message || "Invalid or expired coupon code.",
        { duration: 3500 },
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  const clearCoupon = () => {
    setCoupon("");
    setAppliedCoupon(null);
    setDiscount(0);
  };

  const extractErrorMessage = (e, fallback = "Something went wrong.") => {
    let message =
      e?.response?.data?.message ||
      (typeof e?.response?.data === "string" ? e.response.data : "") ||
      e?.message ||
      fallback;
    const msg = String(message).toLowerCase();
    if (msg.includes("minimum order")) {
      return "Order amount is below the minimum required for this coupon.";
    }
    if (msg.includes("already used")) {
      return "You've already used this coupon before.";
    }
    return message;
  };

  const submitLockRef = useRef(false);
  const idempotencyRef = useRef({ signature: null, key: null });

  const getCheckoutIdempotencyKey = (signature) => {
    if (
      idempotencyRef.current.signature === signature &&
      idempotencyRef.current.key
    ) {
      return idempotencyRef.current.key;
    }
    const nextKey = createIdempotencyKey("chk");
    idempotencyRef.current = { signature, key: nextKey };
    return nextKey;
  };

  const resetCheckoutIdempotency = () => {
    idempotencyRef.current = { signature: null, key: null };
    submitLockRef.current = false;
  };

  const handlePlaceOrder = async () => {
    if (loading || submitLockRef.current) return;
    if (storeSettings.maintenanceMode) {
      toast.error(
        "Store is currently in maintenance mode. New orders are temporarily paused.",
      );
      return;
    }
    if (serviceClosed) {
      toast.error(
        `Orders are accepted only between ${formatServiceHoursRange(storeSettings)}. Please try again during service hours.`,
      );
      return;
    }
    if (!isFullyPaid && availablePaymentOptions.length === 0) {
      toast.error(
        "All payment methods are currently disabled. Please try again later.",
      );
      return;
    }
    if (!isFullyPaid && paymentMethod === "COD" && storeSettings.enableCod === false) {
      toast.error("Cash on Delivery (COD) is currently disabled.");
      return;
    }
    if (
      !isFullyPaid &&
      paymentMethod !== "COD" &&
      storeSettings.enableOnline === false
    ) {
      toast.error("Online payments are currently disabled.");
      return;
    }

    submitLockRef.current = true;
    setLoading(true);
    const activeCouponCode = appliedCoupon || coupon.trim() || null;
    const attemptSignature = `${paymentMethod}|${activeCouponCode || ""}|${Boolean(useWallet)}|${finalPayable}|${itemCount}`;
    const attemptKey = getCheckoutIdempotencyKey(attemptSignature);

    try {
      // ── CASE 1: Fully covered by Wallet OR Cash on Delivery ──
      if (isFullyPaid || paymentMethod === "COD") {
        const orderRes = await placeOrder(
          {
            couponCode: activeCouponCode,
            useWallet: useWallet || false,
          },
          `${attemptKey}-order`,
        );
        const orderNumber = orderRes.data.orderNumber;
        const finalAmount = Number(orderRes.data.finalAmount || 0);

        if (finalAmount === 0) {
          resetCheckoutIdempotency();
          toast.success("Order placed successfully using wallet balance!", {
            duration: 3500,
          });
          navigate("/user/orders");
          return;
        }

        await createPayment(
          orderNumber,
          { paymentMethod: "COD" },
          `${attemptKey}-cod`,
        );
        resetCheckoutIdempotency();
        toast.success(
          "Order placed successfully! Cash on Delivery selected.",
          { duration: 3500 },
        );
        navigate("/user/orders");
        return;
      }

      // ── CASE 2: Online Payment (UPI / CARD / NET_BANKING) ──
      // Order is NOT placed until Razorpay payment succeeds AND is verified on server.
      if (!window.Razorpay) {
        try {
          await loadExternalScript("https://checkout.razorpay.com/v1/checkout.js");
        } catch {
          // handled below
        }
      }
      if (!window.Razorpay) {
        submitLockRef.current = false;
        toast.error(
          "Payment gateway could not load. Please refresh and try again.",
          { duration: 4000 },
        );
        setLoading(false);
        return;
      }

      const initRes = await initiateRazorpayCheckout(
        {
          couponCode: activeCouponCode,
          useWallet: useWallet || false,
          paymentMethod,
        },
        `${attemptKey}-init`,
      );

      if (initRes.data?.walletCovered) {
        const orderRes = await placeOrder(
          {
            couponCode: activeCouponCode,
            useWallet: true,
          },
          `${attemptKey}-wallet-order`,
        );
        resetCheckoutIdempotency();
        toast.success(
          `Order #${orderRes.data.orderNumber} placed using wallet balance!`,
          { duration: 3500 },
        );
        navigate("/user/orders");
        return;
      }

      let paymentFinished = false;
      let paymentFailed = false;

      const options = {
        key: "rzp_test_SdPjHhxR9DivA1",
        amount: initRes.data.amount,
        currency: initRes.data.currency || "INR",
        name: "RAJBHOG",
        description: `Order payment (${itemCount} ${itemCount === 1 ? "item" : "items"})`,
        order_id: initRes.data.gatewayOrderId,
        handler: async function (response) {
          paymentFinished = true;
          const toastId = toast.loading("Verifying payment & placing order…");
          const verifyKey = response.razorpay_order_id
            ? `verify-${response.razorpay_order_id}`
            : `${attemptKey}-verify`;
          try {
            const placedRes = await verifyAndPlaceOrder(
              {
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                couponCode: activeCouponCode,
                useWallet: useWallet || false,
                paymentMethod,
              },
              verifyKey,
            );
            resetCheckoutIdempotency();
            toast.dismiss(toastId);
            toast.success(
              `Payment successful! Order #${placedRes.data.orderNumber} confirmed.`,
              { duration: 4000 },
            );
            navigate("/user/orders");
          } catch (err) {
            submitLockRef.current = false;
            toast.dismiss(toastId);
            toast.error(
              extractErrorMessage(
                err,
                "Payment verification failed. Your order was not placed.",
              ),
              { duration: 5000 },
            );
            setLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            if (!paymentFinished && !paymentFailed) {
              resetCheckoutIdempotency();
              toast.error(
                "Payment cancelled. Your order was not placed and your cart is safe.",
                { duration: 4000 },
              );
            }
            submitLockRef.current = false;
            setLoading(false);
          },
        },
        theme: {
          color: "#6d1431",
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on("payment.failed", function (resp) {
        paymentFailed = true;
        resetCheckoutIdempotency();
        const reason =
          resp?.error?.description ||
          resp?.error?.reason ||
          "Transaction was declined.";
        toast.error(
          `Payment failed: ${reason} Your order was not placed.`,
          { duration: 5000 },
        );
        setLoading(false);
      });

      rzp.open();
    } catch (e) {
      submitLockRef.current = false;
      toast.error(
        extractErrorMessage(
          e,
          "Unable to process checkout. Your order was not placed.",
        ),
        { duration: 4500 },
      );
      setLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="rup-page">
        <PageLoader message="Preparing checkout…" />
      </div>
    );
  }

  if (!cartItems.length || !address) {
    return (
      <div className="rup-page">
        <div className="rup-empty">
          <span className="rup-empty-ico">
            <Package size={26} />
          </span>
          <h3>Your cart is empty</h3>
          <p>Add fresh essentials to your cart before proceeding to checkout.</p>
          <button
            type="button"
            className="rup-btn-primary"
            onClick={() => navigate("/user/categories")}
          >
            Browse Categories
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rup-page">
      {/* Breadcrumb */}
      <div className="rup-crumb-bar">
        <button
          type="button"
          className="rup-btn-outline"
          onClick={() => navigate("/user/cart")}
        >
          <ArrowLeft size={15} /> Back to Cart
        </button>
        <nav className="rup-crumb" aria-label="Breadcrumb">
          <button type="button" onClick={() => navigate("/user/cart")}>
            Cart
          </button>
          <span>›</span>
          <span className="rup-crumb-cur">Checkout</span>
        </nav>
      </div>

      {/* Hero */}
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Lock size={12} /> Secure Checkout
          </span>
          <h1 className="rup-title">
            Complete Your <em>Order</em>
          </h1>
          <p className="rup-sub">
            Review your delivery address, apply any coupon or wallet balance,
            and choose your preferred payment method.
          </p>
        </div>
        <div className="rup-hero-actions">
          <span className="rup-btn-ghost" style={{ cursor: "default" }}>
            <Package size={15} />
            {itemCount} {itemCount === 1 ? "Item" : "Items"}
          </span>
        </div>
      </section>

      <div className="rup-detail-layout">
        {/* LEFT COLUMN */}
        <div className="rup-col">
          {/* Delivery Address */}
          <section className="rup-panel">
            <div className="rup-section-head">
              <div className="rup-section-title">
                <span className="rup-section-ico">
                  <MapPin size={18} />
                </span>
                <h2>Delivery Address</h2>
              </div>
              <span className="rup-badge tone-green">
                <CheckCircle size={11} /> Default
              </span>
            </div>

            <div
              className="rup-info-box"
              style={{ alignItems: "center", flexWrap: "wrap" }}
            >
              <span className="rup-info-ico">
                <MapPin size={16} />
              </span>
              <div style={{ flex: 1, minWidth: 180 }}>
                <p className="rup-info-val">{address.addressLine1}</p>
                {address.addressLine2 && (
                  <p className="rup-row-sub">{address.addressLine2}</p>
                )}
                <p className="rup-row-sub">
                  {address.city}, {address.state} — {address.pincode}
                </p>
              </div>
              <button
                type="button"
                className="rup-link-btn"
                onClick={() => navigate("/user/settings")}
              >
                Change <ChevronRight size={13} />
              </button>
            </div>

            <div className="rup-alert-note is-info">
              <Clock size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                Estimated local delivery: <strong>Today, 2–4 hrs</strong>
              </span>
            </div>
          </section>

          {/* Order Items */}
          <section className="rup-panel">
            <div className="rup-section-head">
              <div className="rup-section-title">
                <span className="rup-section-ico">
                  <Package size={18} />
                </span>
                <h2>Order Items</h2>
              </div>
              <span className="rup-badge tone-maroon">
                {cartItems.length}{" "}
                {cartItems.length === 1 ? "product" : "products"}
              </span>
            </div>

            <div className="rup-list">
              {cartItems.map((item) => (
                <div key={item.id} className="rup-row">
                  <span className="rup-stat-ico tone-maroon">
                    <Package size={18} />
                  </span>
                  <div className="rup-row-main">
                    <p className="rup-row-title">{item.productName}</p>
                    <p className="rup-row-sub">
                      {item.unit} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="rup-row-amt">₹{item.totalPrice}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Payment Method */}
          <section className="rup-panel">
            <div className="rup-section-head">
              <div className="rup-section-title">
                <span className="rup-section-ico">
                  <CreditCard size={18} />
                </span>
                <h2>Payment Method</h2>
              </div>
            </div>

            {(storeSettings.maintenanceMode || serviceClosed) && (
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: "rgba(180, 83, 9, 0.08)",
                  border: "1px solid rgba(180, 83, 9, 0.25)",
                  color: "#78350f",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  marginBottom: 14,
                }}
              >
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  {storeSettings.maintenanceMode ? (
                    <>
                      Store is currently in <strong>Maintenance Mode</strong>. New orders are temporarily paused.
                    </>
                  ) : (
                    <>
                      Store is currently <strong>Closed</strong>. Orders are accepted daily from{" "}
                      <strong>{formatServiceHoursRange(storeSettings)}</strong>.
                    </>
                  )}
                </span>
              </div>
            )}

            {!isFullyPaid ? (
              availablePaymentOptions.length > 0 ? (
                <div className="rup-pay-grid" role="radiogroup">
                  {availablePaymentOptions.map((opt) => {
                  const active = paymentMethod === opt.key;
                  const OptIcon = opt.Icon;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`rup-pay-option ${active ? "is-active" : ""}`}
                      onClick={() => setPaymentMethod(opt.key)}
                    >
                      <span className="rup-pay-ico">
                        <OptIcon size={18} />
                      </span>
                      <span className="rup-pay-text">
                        <strong>{opt.title}</strong>
                        <span>{opt.desc}</span>
                      </span>
                      {active && (
                        <CheckCircle
                          size={18}
                          color="#6d1431"
                          style={{ flexShrink: 0 }}
                        />
                      )}
                    </button>
                  );
                })}
                </div>
              ) : (
                <div
                  style={{
                    padding: "14px 16px",
                    borderRadius: 12,
                    background: "rgba(185, 28, 28, 0.06)",
                    border: "1px solid rgba(185, 28, 28, 0.2)",
                    color: "#7f1d1d",
                    fontSize: "0.84rem",
                    fontWeight: 600,
                  }}
                >
                  Both Cash on Delivery and Online Payments are currently disabled by the store. You can still place an order if your Wallet covers the full amount, or check back shortly.
                </div>
              )
            ) : (
              <div className="rup-alert-note is-success">
                <Wallet size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <strong>Fully Paid via Wallet</strong>
                  <p style={{ marginTop: 2 }}>
                    No additional payment is required for this order.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT SIDEBAR: Summary */}
        <div className="rup-col">
          <div className="rup-summary-card">
            <div className="rup-summary-head">
              <ReceiptText size={18} />
              <span>Order Summary</span>
            </div>

            <div className="rup-summary-body">
              <div className="rup-kv">
                <span>Subtotal ({itemCount} items)</span>
                <strong>₹{subtotal.toFixed(2)}</strong>
              </div>
              {discount > 0 && (
                <div className="rup-kv">
                  <span>
                    Discount
                    {appliedCoupon && (
                      <span
                        className="rup-badge tone-gold"
                        style={{ marginLeft: 6 }}
                      >
                        {appliedCoupon}
                      </span>
                    )}
                  </span>
                  <strong style={{ color: "#15803d" }}>
                    − ₹{discount.toFixed(2)}
                  </strong>
                </div>
              )}
              {walletUsed > 0 && (
                <div className="rup-kv">
                  <span>Wallet Used</span>
                  <strong style={{ color: "#15803d" }}>
                    − ₹{walletUsed.toFixed(2)}
                  </strong>
                </div>
              )}
              <div className="rup-kv">
                <span>Delivery</span>
                <strong
                  style={{
                    color: "#15803d",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Zap size={13} /> FREE
                </strong>
              </div>

              <div className="rup-hr" />

              {/* Coupon */}
              <div className="rup-field">
                <label
                  htmlFor="checkout-coupon"
                  className="rup-label"
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <BadgePercent size={13} /> Coupon Code
                </label>
                <div className="rup-coupon-row">
                  <input
                    id="checkout-coupon"
                    className="rup-input"
                    type="text"
                    placeholder="e.g. SAVE10"
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                    disabled={Boolean(appliedCoupon)}
                  />
                  {appliedCoupon ? (
                    <button
                      type="button"
                      className="rup-btn-danger"
                      onClick={clearCoupon}
                      aria-label="Remove coupon"
                      style={{ padding: "0 14px" }}
                    >
                      <X size={15} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="rup-btn-primary"
                      onClick={handleApplyCoupon}
                      disabled={applyingCoupon || !coupon.trim()}
                      style={{ padding: "0 16px" }}
                    >
                      {applyingCoupon ? "…" : "Apply"}
                    </button>
                  )}
                </div>
                {appliedCoupon && (
                  <div className="rup-alert-note is-success">
                    <CheckCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>
                      &ldquo;{appliedCoupon}&rdquo; applied — saving ₹
                      {discount.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>

              {/* Wallet */}
              <div className="rup-field">
                <label className="rup-wallet-toggle">
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 10,
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      color: "#1e0d12",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={useWallet}
                      onChange={(e) => setUseWallet(e.target.checked)}
                      disabled={walletBalance === 0}
                    />
                    <Wallet size={15} color="#6d1431" />
                    Use Wallet Balance
                  </span>
                  <strong
                    style={{
                      fontSize: "0.86rem",
                      color: walletBalance === 0 ? "#766267" : "#4c0d21",
                    }}
                  >
                    ₹{walletBalance.toFixed(2)}
                  </strong>
                </label>
                {useWallet && walletUsed > 0 && (
                  <p
                    style={{
                      fontSize: "0.78rem",
                      color: "#15803d",
                      fontWeight: 700,
                    }}
                  >
                    ₹{walletUsed.toFixed(2)} will be deducted from your wallet.
                  </p>
                )}
                {walletBalance === 0 && (
                  <p style={{ fontSize: "0.76rem", color: "#766267" }}>
                    Your wallet balance is currently empty.
                  </p>
                )}
              </div>

              <div className="rup-hr" />

              {/* Total */}
              <div className="rup-total-box">
                <div>
                  <p
                    style={{
                      fontSize: "0.82rem",
                      fontWeight: 800,
                      color: "#4c0d21",
                    }}
                  >
                    Total Payable
                  </p>
                  <p style={{ fontSize: "0.73rem", color: "#766267" }}>
                    Inclusive of all taxes
                  </p>
                </div>
                <strong>₹{finalPayable.toFixed(2)}</strong>
              </div>

              <button
                type="button"
                className="rup-btn-gold"
                style={{ width: "100%", minHeight: 46, fontSize: "0.92rem" }}
                disabled={
                  loading ||
                  storeSettings.maintenanceMode ||
                  serviceClosed ||
                  (!isFullyPaid && availablePaymentOptions.length === 0)
                }
                onClick={handlePlaceOrder}
              >
                <CheckCircle size={17} />
                {storeSettings.maintenanceMode
                  ? "Store Under Maintenance"
                  : serviceClosed
                    ? `Store Closed (${formatServiceHoursRange(storeSettings)})`
                    : !isFullyPaid && availablePaymentOptions.length === 0
                    ? "Payments Temporarily Unavailable"
                    : loading
                      ? isFullyPaid || paymentMethod === "COD"
                        ? "Placing Order…"
                        : "Waiting for Payment…"
                      : isFullyPaid
                        ? "Place Order with Wallet"
                        : paymentMethod === "COD"
                          ? `Place Order (COD) · ₹${finalPayable.toFixed(2)}`
                          : `Pay & Place Order · ₹${finalPayable.toFixed(2)}`}
              </button>

              <p
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  color: "#766267",
                }}
              >
                <ShieldCheck size={14} color="#15803d" />
                100% secure &amp; encrypted checkout
              </p>

              <p
                style={{
                  margin: "6px 0 0",
                  textAlign: "center",
                  fontSize: "0.72rem",
                  color: "#7b7266",
                  lineHeight: 1.5,
                }}
              >
                By placing your order, you agree to our{" "}
                <Link to="/terms" style={{ color: "#6d1431", fontWeight: 600 }}>
                  Terms &amp; Conditions
                </Link>{" "}
                and{" "}
                <Link to="/privacy-policy" style={{ color: "#6d1431", fontWeight: 600 }}>
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
