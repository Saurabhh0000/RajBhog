// src/pages/OrderDetail.jsx
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Building,
  CheckCircle,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  FileText,
  Hash,
  HelpCircle,
  IndianRupee,
  KeyRound,
  MapPin,
  Navigation,
  Package,
  Phone,
  Printer,
  Receipt,
  RefreshCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import {
  cancelOrder,
  getInvoice,
  getOrderByNumber,
  rateDeliveryPartner,
  requestReturn,
} from "../api/user/orderApi";
import PageLoader from "../components/PageLoader";
import CancelOrderModal from "./CancelOrderModal";
import ReturnModal from "./ReturnModal";
import { getErrorMessage, getErrorMessageAsync } from "../utils/getErrorMessage";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/UserPortal.css";

const STATUS_CFG = {
  PLACED: { label: "Order Placed", tone: "amber", Icon: CheckSquare },
  CONFIRMED: { label: "Confirmed", tone: "sky", Icon: BadgeCheck },
  PACKED: { label: "Packed", tone: "gold", Icon: Package },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", tone: "sky", Icon: Truck },
  DELIVERED: { label: "Delivered", tone: "green", Icon: CheckCircle },
  CANCELLED: { label: "Cancelled", tone: "rose", Icon: XCircle },
  RETURN_REQUESTED: {
    label: "Return Requested",
    tone: "amber",
    Icon: RefreshCcw,
  },
  RETURN_APPROVED: {
    label: "Return Approved",
    tone: "sky",
    Icon: CheckCircle2,
  },
  RETURN_REJECTED: {
    label: "Return Rejected",
    tone: "rose",
    Icon: XCircle,
  },
  PICKUP_SCHEDULED: {
    label: "Pickup Scheduled",
    tone: "sky",
    Icon: Truck,
  },
  RETURN_PICKED_UP: {
    label: "Picked Up for QC",
    tone: "gold",
    Icon: Package,
  },
  QC_PASSED: {
    label: "QC Passed & Refunded",
    tone: "green",
    Icon: CheckCircle2,
  },
  QC_FAILED: {
    label: "QC Failed (No Refund)",
    tone: "rose",
    Icon: XCircle,
  },
};

const STEP_DESC = {
  PLACED: "Your order has been successfully placed.",
  CONFIRMED: "Our team has confirmed your order.",
  PACKED: "Your order is packed and ready for dispatch.",
  OUT_FOR_DELIVERY: "Your order is on its way to you.",
  DELIVERED: "Your order has been delivered. Enjoy!",
  CANCELLED: "This order was cancelled.",
  RETURN_REQUESTED: "Return requested. Awaiting store review.",
  RETURN_APPROVED: "Return approved! Pickup will be scheduled shortly.",
  RETURN_REJECTED: "Your return request was rejected.",
  PICKUP_SCHEDULED: "Pickup scheduled for our delivery partner to inspect the item.",
  RETURN_PICKED_UP: "Item picked up and brought to the store for quality check.",
  QC_PASSED: "Quality check passed! Refund has been credited to your wallet.",
  QC_FAILED: "Quality check failed. No refund could be processed.",
};

const TIMELINE_ORDER = [
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

function getTimeline(status) {
  if (status === "CANCELLED") {
    return ["PLACED", "CANCELLED"];
  }
  if (status === "RETURN_REQUESTED") {
    return [...TIMELINE_ORDER, "RETURN_REQUESTED"];
  }
  if (status === "RETURN_APPROVED" || status === "RETURN_REJECTED") {
    return [...TIMELINE_ORDER, "RETURN_REQUESTED", status];
  }
  if (status === "PICKUP_SCHEDULED") {
    return [...TIMELINE_ORDER, "RETURN_REQUESTED", "RETURN_APPROVED", "PICKUP_SCHEDULED"];
  }
  if (status === "RETURN_PICKED_UP") {
    return [...TIMELINE_ORDER, "RETURN_REQUESTED", "RETURN_APPROVED", "PICKUP_SCHEDULED", "RETURN_PICKED_UP"];
  }
  if (status === "QC_PASSED" || status === "QC_FAILED") {
    return [
      ...TIMELINE_ORDER,
      "RETURN_REQUESTED",
      "RETURN_APPROVED",
      "PICKUP_SCHEDULED",
      "RETURN_PICKED_UP",
      status,
    ];
  }
  const idx = TIMELINE_ORDER.indexOf(status);
  return idx >= 0 ? TIMELINE_ORDER.slice(0, idx + 1) : ["PLACED"];
}

function isReturnEligible(order) {
  if (!order || order.orderStatus !== "DELIVERED") return false;
  if (typeof order.returnEligible === "boolean") return order.returnEligible;
  if (!order.deliveredAt) return false;
  const delivered = new Date(
    /([zZ]|[+-]\d{2}:?\d{2})$/.test(String(order.deliveredAt))
      ? order.deliveredAt
      : `${order.deliveredAt}Z`,
  );
  return Date.now() < delivered.getTime() + 24 * 60 * 60 * 1000;
}

function PaymentIcon({ method, size = 16 }) {
  const m = (method || "").toLowerCase();
  if (m.includes("upi") || m.includes("card") || m.includes("credit") || m.includes("debit")) {
    return <CreditCard size={size} />;
  }
  if (m.includes("net") || m.includes("banking")) {
    return <Building size={size} />;
  }
  if (m.includes("wallet")) {
    return <Wallet size={size} />;
  }
  return <Banknote size={size} />;
}

function fmtDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isOnlinePayment(method) {
  if (!method) return false;
  const m = method.toLowerCase();
  return !m.includes("cash") && !m.includes("cod");
}

export default function OrderDetail() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showInvoice, setShowInvoice] = useState(false);
  const [invoiceUrl, setInvoiceUrl] = useState(null);
  const [returnOrder, setReturnOrder] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [riderStars, setRiderStars] = useState(0);
  const [riderComment, setRiderComment] = useState("");
  const [ratingBusy, setRatingBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const res = await getOrderByNumber(orderNumber);
      setOrder(res.data);
    } catch {
      toast.error("Order not found. Redirecting to your orders.");
      navigate("/user/orders");
    } finally {
      setLoading(false);
    }
  }, [orderNumber, navigate]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useLiveUpdates(
    ["ORDER_STATUS", "PAYMENT_UPDATED", "RETURN_REQUESTED", "RIDER_LOCATION", "QC_PASSED", "QC_FAILED"],
    () => {
      getOrderByNumber(orderNumber)
        .then((res) => setOrder(res.data))
        .catch(() => {});
    },
  );

  // Auto-refresh order every 12s while delivery partner is actively en route
  useEffect(() => {
    const activeStatus = String(order?.orderStatus || "").toUpperCase();
    const shouldPoll =
      activeStatus === "OUT_FOR_DELIVERY" ||
      activeStatus === "PICKUP_SCHEDULED" ||
      activeStatus === "RETURN_PICKED_UP";
    if (!shouldPoll) return undefined;
    const timer = window.setInterval(() => {
      getOrderByNumber(orderNumber)
        .then((res) => setOrder(res.data))
        .catch(() => {});
    }, 12000);
    return () => window.clearInterval(timer);
  }, [order?.orderStatus, orderNumber]);

  const closeInvoice = useCallback(() => {
    setInvoiceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setShowInvoice(false);
  }, []);

  useEffect(() => {
    if (!showInvoice) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") closeInvoice();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [showInvoice, closeInvoice]);

  useEffect(() => {
    const onRated = (e) => {
      if (e?.detail?.orderNumber === orderNumber) {
        setOrder(e.detail);
      }
    };
    window.addEventListener("rb:delivery-rated", onRated);
    return () => window.removeEventListener("rb:delivery-rated", onRated);
  }, [orderNumber]);

  const handleRateRider = async () => {
    if (!riderStars) {
      toast.error("Please tap a star rating (1 to 5)");
      return;
    }
    const prevOrder = order;
    const trimmedComment = riderComment.trim();
    setOrder((prev) =>
      prev
        ? {
            ...prev,
            deliveryRating: riderStars,
            deliveryRatingComment: trimmedComment,
          }
        : prev,
    );
    toast.success("Thank you for rating your delivery partner!");
    setRatingBusy(true);
    try {
      const res = await rateDeliveryPartner(
        order.orderNumber,
        riderStars,
        trimmedComment,
      );
      setOrder(res.data);
    } catch (e) {
      setOrder(prevOrder);
      toast.error(getErrorMessage(e, "Could not submit delivery rating"));
    } finally {
      setRatingBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    const prevOrder = order;
    setOrder((prev) => (prev ? { ...prev, orderStatus: "CANCELLED" } : prev));
    setShowCancelModal(false);
    toast.success("Your order has been cancelled successfully.");
    try {
      await cancelOrder(order.orderNumber);
      loadOrder();
    } catch (e) {
      setOrder(prevOrder);
      toast.error(
        getErrorMessage(e, "Unable to cancel this order at the moment."),
      );
    }
  };

  const handleViewInvoice = async () => {
    try {
      const res = await getInvoice(order.orderNumber);
      if (res.data?.type && res.data.type.includes("json")) {
        const text = await res.data.text();
        let msg = "Failed to load invoice. Please try again.";
        try {
          msg = JSON.parse(text)?.message || msg;
        } catch {
          /* ignore parse error */
        }
        toast.error(msg);
        return;
      }
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setInvoiceUrl(url);
      setShowInvoice(true);
    } catch (err) {
      toast.error(
        await getErrorMessageAsync(err, "Failed to load invoice. Please try again."),
      );
    }
  };

  const handleDownload = async () => {
    try {
      const res = await getInvoice(order.orderNumber);
      const url = URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice_${order.orderNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download invoice. Please try again.");
    }
  };

  const handlePrint = () => {
    if (!invoiceUrl) return;
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.src = invoiceUrl;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      iframe.contentWindow.print();
    };
  };

  if (loading || !order) {
    return (
      <div className="rup-page">
        <PageLoader message="Loading order details…" />
      </div>
    );
  }

  const statusCfg = STATUS_CFG[order.orderStatus] || STATUS_CFG.PLACED;
  const StatusIco = statusCfg.Icon;
  const timeline = getTimeline(order.orderStatus);
  const canCancel = ["PLACED", "CONFIRMED"].includes(order.orderStatus);
  const canReturn = isReturnEligible(order);
  const isOnline = isOnlinePayment(order.paymentMethod);
  const items = order.items || [];

  return (
    <div className="rup-page">
      {/* Breadcrumb */}
      <div className="rup-crumb-bar">
        <button
          type="button"
          className="rup-btn-outline"
          onClick={() => navigate("/user/orders")}
        >
          <ArrowLeft size={15} /> Back to Orders
        </button>
        <nav className="rup-crumb" aria-label="Breadcrumb">
          <button type="button" onClick={() => navigate("/user/dashboard")}>
            Dashboard
          </button>
          <span>›</span>
          <button type="button" onClick={() => navigate("/user/orders")}>
            Orders
          </button>
          <span>›</span>
          <span className="rup-crumb-cur">#{order.orderNumber}</span>
        </nav>
      </div>

      {/* Hero */}
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <StatusIco size={12} /> {statusCfg.label}
          </span>
          <h1 className="rup-title">
            Order <em>#{order.orderNumber}</em>
          </h1>
          <p className="rup-sub" style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Clock size={14} /> Placed on {fmtDate(order.createdAt)} ·{" "}
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>

        <div className="rup-hero-actions">
          {order.orderStatus === "DELIVERED" && (
            <button
              type="button"
              className="rup-btn-gold"
              onClick={handleViewInvoice}
            >
              <FileText size={15} /> View Invoice
            </button>
          )}
          {canReturn && (
            <button
              type="button"
              className="rup-btn-ghost"
              onClick={() => setReturnOrder(order.orderNumber)}
            >
              <RefreshCcw size={15} /> Request Return
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              className="rup-btn-danger"
              onClick={() => setShowCancelModal(true)}
            >
              <XCircle size={15} /> Cancel Order
            </button>
          )}
        </div>
      </section>

      {/* Main 2-column layout */}
      <div className="rup-detail-layout">
        {/* LEFT COLUMN */}
        <div className="rup-col">
          {/* Timeline */}
          <section className="rup-panel">
            <div className="rup-section-head">
              <div className="rup-section-title">
                <span className="rup-section-ico">
                  <Clock size={18} />
                </span>
                <h2>Order Timeline</h2>
              </div>
              <span className={`rup-badge tone-${statusCfg.tone}`}>
                <StatusIco size={12} /> {statusCfg.label}
              </span>
            </div>

            <div className="rup-timeline">
              {timeline.map((status, idx) => {
                const cfg = STATUS_CFG[status] || STATUS_CFG.PLACED;
                const Icon = cfg.Icon;
                const isLast = idx === timeline.length - 1;
                const isDanger =
                  status === "CANCELLED" ||
                  status === "RETURN_REJECTED" ||
                  status === "QC_FAILED";
                const stateClass = isDanger
                  ? "is-danger"
                  : isLast
                    ? "is-current"
                    : "is-completed";

                return (
                  <div key={status} className={`rup-step ${stateClass}`}>
                    <div className="rup-step-track">
                      <span className="rup-step-dot">
                        <Icon size={15} />
                      </span>
                      {!isLast && <span className="rup-step-line" />}
                    </div>
                    <div className="rup-step-text">
                      <p className="rup-step-title">{cfg.label}</p>
                      <p className="rup-step-desc">{STEP_DESC[status]}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Items */}
          <section className="rup-panel">
            <div className="rup-section-head">
              <div className="rup-section-title">
                <span className="rup-section-ico">
                  <ShoppingBag size={18} />
                </span>
                <h2>Order Items</h2>
              </div>
              <span className="rup-badge tone-maroon">
                {items.length} {items.length === 1 ? "item" : "items"}
              </span>
            </div>

            <div className="rup-list">
              {items.map((item, idx) => (
                <div key={`${item.productName}-${idx}`} className="rup-row">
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

          {/* 4-Digit Delivery OTP Card (shown ONLY to customer while OUT_FOR_DELIVERY) */}
          {order.orderStatus === "OUT_FOR_DELIVERY" && order.deliveryOtp && (
            <section
              className="rup-panel"
              style={{
                background: "linear-gradient(135deg, #2b0612 0%, #5e1129 100%)",
                border: "1px solid rgba(244, 196, 48, 0.45)",
                color: "#fffaf0",
              }}
            >
              <div className="rup-section-head">
                <div className="rup-section-title">
                  <span
                    className="rup-section-ico"
                    style={{
                      background: "rgba(244, 196, 48, 0.2)",
                      color: "#fde68a",
                    }}
                  >
                    <KeyRound size={18} />
                  </span>
                  <h2 style={{ color: "#fffaf0" }}>Delivery Verification OTP</h2>
                </div>
                <span
                  className="rup-badge"
                  style={{
                    background: "rgba(244, 196, 48, 0.22)",
                    color: "#fde68a",
                    border: "1px solid rgba(244, 196, 48, 0.4)",
                  }}
                >
                  4-Digit Code
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 14,
                }}
              >
                <div style={{ display: "flex", gap: 10 }}>
                  {String(order.deliveryOtp)
                    .slice(0, 4)
                    .split("")
                    .map((digit, i) => (
                      <span
                        key={i}
                        style={{
                          width: 48,
                          height: 54,
                          borderRadius: 14,
                          background: "#fffaf0",
                          color: "#3d0a1a",
                          fontSize: "1.6rem",
                          fontWeight: 800,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: "0 8px 18px -6px rgba(0, 0, 0, 0.35)",
                        }}
                      >
                        {digit}
                      </span>
                    ))}
                </div>
                <p
                  style={{
                    fontSize: "0.82rem",
                    color: "rgba(255, 248, 236, 0.85)",
                    maxWidth: 320,
                    lineHeight: 1.5,
                  }}
                >
                  Share this <strong>4-digit OTP</strong> with your delivery
                  partner only after receiving your items in good condition.
                </p>
              </div>
            </section>
          )}

          {/* Rate Delivery Partner Card (after delivery) */}
          {order.deliveryPartner &&
            (order.orderStatus === "DELIVERED" ||
              order.orderStatus === "RETURN_REQUESTED" ||
              order.orderStatus === "RETURN_APPROVED" ||
              order.orderStatus === "RETURN_REJECTED" ||
              order.orderStatus === "PICKUP_SCHEDULED" ||
              order.orderStatus === "RETURN_PICKED_UP" ||
              order.orderStatus === "QC_PASSED" ||
              order.orderStatus === "QC_FAILED") && (
              <section className="rup-panel">
                <div className="rup-section-head">
                  <div className="rup-section-title">
                    <span className="rup-section-ico" style={{ background: "#fef5d8", color: "#b87b0e" }}>
                      <Star size={18} />
                    </span>
                    <h2>Rate Delivery Partner</h2>
                  </div>
                  {order.deliveryRating && (
                    <span className="rup-badge tone-green">
                      Rated {order.deliveryRating}/5 ★
                    </span>
                  )}
                </div>

                {order.deliveryRating ? (
                  <div
                    style={{
                      padding: "13px 15px",
                      borderRadius: 14,
                      background: "#ecfdf3",
                      border: "1px solid #bbf7d0",
                      color: "#15803d",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 4 }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={16}
                          fill={s <= order.deliveryRating ? "#f4c430" : "none"}
                          color={s <= order.deliveryRating ? "#b87b0e" : "#cbd5e1"}
                        />
                      ))}
                      <strong style={{ marginLeft: 8, fontSize: "0.86rem" }}>
                        Thank you for rating {order.deliveryPartner.fullName}!
                      </strong>
                    </div>
                    {order.deliveryRatingComment && (
                      <p style={{ fontSize: "0.82rem", color: "#166534" }}>
                        “{order.deliveryRatingComment}”
                      </p>
                    )}
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <p style={{ fontSize: "0.84rem", color: "#4a3a3f" }}>
                      How was your delivery experience with{" "}
                      <strong>{order.deliveryPartner.fullName}</strong>? Your
                      rating helps reward top-performing riders!
                    </p>
                    <div style={{ display: "flex", gap: 8 }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRiderStars(star)}
                          aria-label={`Rate ${star} stars`}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 12,
                            border:
                              star <= riderStars
                                ? "1.5px solid #d97706"
                                : "1px solid #eadfce",
                            background:
                              star <= riderStars ? "#fef5d8" : "#fcf8f2",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Star
                            size={21}
                            fill={star <= riderStars ? "#f4c430" : "none"}
                            color={star <= riderStars ? "#b87b0e" : "#9ca3af"}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      placeholder="Optional note (polite, fast, on time…)"
                      value={riderComment}
                      onChange={(e) => setRiderComment(e.target.value)}
                      style={{
                        width: "100%",
                        minHeight: 74,
                        padding: "10px 12px",
                        borderRadius: 12,
                        border: "1px solid #eadfce",
                        background: "#fcf8f2",
                        fontFamily: "inherit",
                        fontSize: "0.84rem",
                        outline: "none",
                      }}
                    />
                    <div>
                      <button
                        type="button"
                        className="rup-btn-primary"
                        disabled={ratingBusy || !riderStars}
                        onClick={handleRateRider}
                      >
                        <Star size={14} />
                        <span>{ratingBusy ? "Submitting…" : "Submit Delivery Rating"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

          {/* Assigned Delivery Partner & Live Location */}
          {order.deliveryPartner && (
            <section className="rup-panel">
              <div className="rup-section-head">
                <div className="rup-section-title">
                  <span className="rup-section-ico">
                    <Truck size={18} />
                  </span>
                  <h2>
                    {order.orderStatus === "OUT_FOR_DELIVERY"
                      ? "Your Delivery Partner"
                      : "Return Pickup Partner"}
                  </h2>
                </div>
                <span
                  className={`rup-badge tone-${
                    order.deliveryPartner.onDuty ? "green" : "amber"
                  }`}
                >
                  {order.deliveryPartner.onDuty ? "Live · On Duty" : "Assigned"}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                  padding: "14px",
                  borderRadius: 16,
                  background: "#fcf8f2",
                  border: "1px solid #eadfce",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: "linear-gradient(135deg, #6d1431 0%, #3d0a1a 100%)",
                      color: "#fde68a",
                      fontWeight: 800,
                      fontSize: "1.2rem",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {(order.deliveryPartner.fullName || "R").charAt(0).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: 800, fontSize: "0.95rem", color: "#1e0d12" }}>
                      {order.deliveryPartner.fullName || "RAJBHOG Rider"}
                    </p>
                    <p style={{ fontSize: "0.78rem", color: "#766267", marginTop: 2 }}>
                      {[
                        order.deliveryPartner.vehicleType,
                        order.deliveryPartner.vehicleNumber,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Verified Delivery Partner"}
                      {order.deliveryPartner.completedDeliveries > 0
                        ? ` · ${order.deliveryPartner.completedDeliveries} deliveries`
                        : ""}
                      {order.deliveryPartner.ratingCount > 0
                        ? ` · ★ ${order.deliveryPartner.averageRating} (${order.deliveryPartner.ratingCount})`
                        : ""}
                    </p>
                    {order.deliveryPartner.email && (
                      <p style={{ fontSize: "0.73rem", color: "#766267", marginTop: 1 }}>
                        {order.deliveryPartner.email}
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  {order.deliveryPartner.phone && (
                    <a
                      href={`tel:${order.deliveryPartner.phone}`}
                      className="rup-btn-primary"
                      style={{ textDecoration: "none", minHeight: 38, padding: "0 16px" }}
                    >
                      <Phone size={14} />
                      <span>Call {order.deliveryPartner.phone}</span>
                    </a>
                  )}
                </div>
              </div>

              {order.deliveryPartner.currentLatitude != null &&
              order.deliveryPartner.currentLongitude != null ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 8,
                      fontSize: "0.78rem",
                      color: "#4a3a3f",
                    }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700 }}>
                      <Navigation size={14} style={{ color: "#15803d" }} />
                      Live GPS Location
                      {order.deliveryPartner.lastLocationAt && (
                        <small style={{ color: "#766267", fontWeight: 600 }}>
                          · Updated {fmtDate(order.deliveryPartner.lastLocationAt)}
                        </small>
                      )}
                    </span>
                    <a
                      href={`https://www.google.com/maps?q=${order.deliveryPartner.currentLatitude},${order.deliveryPartner.currentLongitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rup-link-btn"
                      style={{ textDecoration: "none" }}
                    >
                      <MapPin size={12} /> Open in Google Maps
                    </a>
                  </div>

                  <div
                    style={{
                      width: "100%",
                      height: 240,
                      borderRadius: 16,
                      overflow: "hidden",
                      border: "1px solid #eadfce",
                      background: "#f5eee3",
                    }}
                  >
                    <iframe
                      title="Delivery Partner Live Location"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      loading="lazy"
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                        order.deliveryPartner.currentLongitude - 0.012
                      }%2C${order.deliveryPartner.currentLatitude - 0.008}%2C${
                        order.deliveryPartner.currentLongitude + 0.012
                      }%2C${order.deliveryPartner.currentLatitude + 0.008}&layer=mapnik&marker=${
                        order.deliveryPartner.currentLatitude
                      }%2C${order.deliveryPartner.currentLongitude}`}
                    />
                  </div>
                </div>
              ) : (
                <div className="rup-alert-note is-info">
                  <MapPin size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    Live GPS location will appear here as soon as your delivery
                    partner starts sharing location during their shift.
                  </span>
                </div>
              )}
            </section>
          )}

          {/* Delivery Address */}
          <section className="rup-panel">
            <div className="rup-section-head">
              <div className="rup-section-title">
                <span className="rup-section-ico">
                  <MapPin size={18} />
                </span>
                <h2>Delivery Address</h2>
              </div>
            </div>
            <div className="rup-info-box">
              <span className="rup-info-ico">
                <MapPin size={16} />
              </span>
              <div>
                <p className="rup-info-label">Shipping To</p>
                <p className="rup-info-val">{order.deliveryAddress || "—"}</p>
              </div>
            </div>
          </section>

          {/* Return Window & Quality Check Info */}
          {canReturn && order.returnWindowEndsAt && (
            <div className="rup-alert-note is-info">
              <Clock size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                24-hour return window is open until{" "}
                <strong>{fmtDate(order.returnWindowEndsAt)}</strong>. Refund is
                processed automatically after pickup quality check passes.
              </span>
            </div>
          )}

          {order.qcNotes && (
            <section className="rup-panel">
              <div className="rup-section-head">
                <div className="rup-section-title">
                  <span className="rup-section-ico">
                    <ShieldCheck size={18} />
                  </span>
                  <h2>Quality Check Report</h2>
                </div>
                <span
                  className={`rup-badge tone-${order.orderStatus === "QC_PASSED" ? "green" : "rose"}`}
                >
                  {order.orderStatus === "QC_PASSED" ? "Passed" : "Failed"}
                </span>
              </div>
              <p style={{ fontSize: "0.88rem", color: "#4a3a3f", lineHeight: 1.5 }}>
                {order.qcNotes}
              </p>
              {order.qcCheckedAt && (
                <p className="rup-row-sub">
                  Checked on {fmtDate(order.qcCheckedAt)}
                </p>
              )}
            </section>
          )}

          {/* Cancellation charge if any */}
          {order.cancellationCharge > 0 && (
            <section className="rup-panel">
              <div className="rup-section-head">
                <div className="rup-section-title">
                  <span className="rup-section-ico" style={{ background: "#fff1f2", color: "#be123c" }}>
                    <AlertTriangle size={18} />
                  </span>
                  <h2>Cancellation Breakdown</h2>
                </div>
              </div>
              <div className="rup-kv">
                <span>Cancellation Charge</span>
                <strong style={{ color: "#be123c" }}>
                  − ₹{order.cancellationCharge}
                </strong>
              </div>
              <div className="rup-kv">
                <span>Refund Amount</span>
                <strong style={{ color: "#15803d" }}>
                  ₹{order.refundAmount}
                </strong>
              </div>
            </section>
          )}
        </div>

        {/* RIGHT SIDEBAR (sticky as a single unit so cards never overlap) */}
        <aside className="rup-sidebar-sticky">
          {/* Bill Summary */}
          <div className="rup-summary-card">
            <div className="rup-summary-head">
              <ClipboardList size={18} />
              <span>Order Summary</span>
            </div>
            <div className="rup-summary-body">
              <div className="rup-kv">
                <span>Items Total</span>
                <strong>₹{order.totalAmount}</strong>
              </div>
              <div className="rup-kv">
                <span>Delivery Charge</span>
                <strong
                  style={{
                    color: order.deliveryCharge === 0 ? "#15803d" : undefined,
                  }}
                >
                  {order.deliveryCharge === 0
                    ? "FREE"
                    : `₹${order.deliveryCharge}`}
                </strong>
              </div>
              {order.discount > 0 && (
                <div className="rup-kv">
                  <span>
                    Coupon Discount
                    {order.couponCode && (
                      <span
                        className="rup-badge tone-gold"
                        style={{ marginLeft: 6 }}
                      >
                        {order.couponCode}
                      </span>
                    )}
                  </span>
                  <strong style={{ color: "#15803d" }}>
                    − ₹{order.discount}
                  </strong>
                </div>
              )}

              <div className="rup-total-box">
                <div>
                  <p style={{ fontSize: "0.82rem", fontWeight: 800, color: "#4c0d21" }}>
                    Total Amount
                  </p>
                  <p style={{ fontSize: "0.73rem", color: "#766267" }}>
                    Inclusive of all taxes
                  </p>
                </div>
                <strong>₹{order.finalAmount}</strong>
              </div>

              <div className="rup-hr" />

              {/* Consolidated Single Payment Card */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span className="rup-label" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <PaymentIcon method={order.paymentMethod} size={13} /> Payment
                  </span>
                  <span className={`rup-badge tone-${isOnline ? "green" : "amber"}`}>
                    {order.paymentStatus || (isOnline ? "Paid" : "Cash on Delivery")}
                  </span>
                </div>

                <div className="rup-info-box">
                  <span className="rup-info-ico">
                    <PaymentIcon method={order.paymentMethod} size={15} />
                  </span>
                  <div>
                    <p className="rup-info-label">Method</p>
                    <p className="rup-info-val">
                      {isOnline
                        ? order.paymentMethod || "Online Payment"
                        : "Cash on Delivery"}
                    </p>
                  </div>
                </div>

                {order.transactionId && (
                  <div className="rup-info-box">
                    <span className="rup-info-ico">
                      <Hash size={15} />
                    </span>
                    <div>
                      <p className="rup-info-label">Transaction ID</p>
                      <p className="rup-info-val is-mono">
                        {order.transactionId}
                      </p>
                    </div>
                  </div>
                )}

                <div className="rup-info-box">
                  <span className="rup-info-ico">
                    <IndianRupee size={15} />
                  </span>
                  <div>
                    <p className="rup-info-label">
                      {isOnline ? "Amount Paid" : "Amount to Pay"}
                    </p>
                    <p className="rup-info-val">₹{order.finalAmount}</p>
                  </div>
                </div>
              </div>

              {order.orderStatus === "DELIVERED" && (
                <>
                  <div className="rup-hr" />
                  <button
                    type="button"
                    className="rup-btn-primary"
                    onClick={handleViewInvoice}
                  >
                    <FileText size={15} /> View Invoice
                  </button>
                </>
              )}

              {canCancel && (
                <button
                  type="button"
                  className="rup-btn-danger"
                  onClick={() => setShowCancelModal(true)}
                >
                  <XCircle size={15} /> Cancel Order
                </button>
              )}

              <div className="rup-hr" />

              <div className="rup-info-box" style={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <HelpCircle size={16} color="#6d1431" />
                  <span style={{ fontSize: "0.81rem", fontWeight: 700, color: "#4a3a3f" }}>
                    Need help with this order?
                  </span>
                </div>
                <button
                  type="button"
                  className="rup-link-btn"
                  onClick={() => navigate("/user/support")}
                >
                  Support
                </button>
              </div>
            </div>
          </div>

          {/* Delivery Assurance */}
          {order.orderStatus !== "CANCELLED" &&
            order.orderStatus !== "DELIVERED" && (
              <section className="rup-panel">
                <div className="rup-section-title">
                  <span className="rup-section-ico">
                    <Truck size={18} />
                  </span>
                  <h2>Delivery Assurance</h2>
                </div>
                <div className="rup-list">
                  {[
                    {
                      icon: <ShieldCheck size={15} />,
                      title: "Safe & Secure Delivery",
                      sub: "Handled with care from store to doorstep.",
                    },
                    {
                      icon: <BadgeCheck size={15} />,
                      title: "Quality Checked",
                      sub: "Every item verified before dispatch.",
                    },
                  ].map(({ icon, title, sub }) => (
                    <div key={title} className="rup-info-box">
                      <span className="rup-info-ico">{icon}</span>
                      <div>
                        <p className="rup-info-val">{title}</p>
                        <p className="rup-row-sub">{sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
        </aside>
      </div>

      {/* Cancel Order Modal */}
      {showCancelModal && (
        <CancelOrderModal
          order={order}
          onClose={() => setShowCancelModal(false)}
          onConfirm={handleConfirmCancel}
        />
      )}

      {/* Return Modal */}
      {returnOrder && (
        <ReturnModal
          orderNumber={returnOrder}
          onClose={() => setReturnOrder(null)}
          onSubmit={async (reason) => {
            try {
              await requestReturn(returnOrder, reason);
              toast.success(
                `Return request for Order #${returnOrder} submitted!`,
              );
              setReturnOrder(null);
              loadOrder();
            } catch (e) {
              toast.error(
                e?.response?.data?.message || "Failed to request return",
              );
              throw e;
            }
          }}
        />
      )}

      {/* Invoice Preview Modal */}
      {showInvoice && (
        <div
          className="rmd-backdrop"
          onClick={closeInvoice}
          role="dialog"
          aria-modal="true"
          aria-label={`Invoice for order ${order.orderNumber}`}
        >
          <div
            className="rmd-modal rup-invoice-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rmd-head">
              <div className="rmd-head-left">
                <span className="rmd-head-ico">
                  <Receipt size={18} />
                </span>
                <div>
                  <h3>Invoice</h3>
                  <p>Order #{order.orderNumber}</p>
                </div>
              </div>
              <button
                type="button"
                className="rmd-close"
                onClick={closeInvoice}
                aria-label="Close invoice"
              >
                <X size={16} />
              </button>
            </div>

            <iframe
              src={invoiceUrl}
              className="rup-invoice-frame"
              title="Invoice Preview"
            />

            <div className="rmd-foot">
              <button
                type="button"
                className="rmd-btn-cancel"
                onClick={handlePrint}
              >
                <Printer size={15} /> Print
              </button>
              <button
                type="button"
                className="rmd-btn-submit"
                onClick={handleDownload}
              >
                <Download size={15} /> Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
