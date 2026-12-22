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
  MapPin,
  Package,
  Printer,
  Receipt,
  RefreshCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import {
  cancelOrder,
  getInvoice,
  getOrderByNumber,
  requestReturn,
} from "../api/user/orderApi";
import PageLoader from "../components/PageLoader";
import ReturnModal from "./ReturnModal";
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
    tone: "green",
    Icon: CheckCircle2,
  },
  RETURN_REJECTED: {
    label: "Return Rejected",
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
  RETURN_REQUESTED: "You have requested a return for this order.",
  RETURN_APPROVED: "Your return has been approved and refund initiated.",
  RETURN_REJECTED: "Your return request was rejected.",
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
  if (
    status === "RETURN_REQUESTED" ||
    status === "RETURN_APPROVED" ||
    status === "RETURN_REJECTED"
  ) {
    if (status === "RETURN_REQUESTED") {
      return [...TIMELINE_ORDER, "RETURN_REQUESTED"];
    }
    return [...TIMELINE_ORDER, "RETURN_REQUESTED", status];
  }
  const idx = TIMELINE_ORDER.indexOf(status);
  return idx >= 0 ? TIMELINE_ORDER.slice(0, idx + 1) : ["PLACED"];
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
  const [cancelling, setCancelling] = useState(false);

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

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    try {
      setCancelling(true);
      await cancelOrder(order.orderNumber);
      toast.success("Your order has been cancelled successfully.");
      loadOrder();
    } catch (e) {
      toast.error(
        e?.response?.data?.message ||
          "Unable to cancel this order at the moment.",
      );
    } finally {
      setCancelling(false);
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
      let msg = "Failed to load invoice. Please try again.";
      if (err?.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          msg = JSON.parse(text)?.message || msg;
        } catch {
          /* ignore parse error */
        }
      } else if (err?.response?.data?.message) {
        msg = err.response.data.message;
      }
      toast.error(msg);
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
  const canReturn = ["DELIVERED", "RETURN_REJECTED"].includes(
    order.orderStatus,
  );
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
              disabled={cancelling}
              onClick={handleCancel}
            >
              <XCircle size={15} /> {cancelling ? "Cancelling…" : "Cancel Order"}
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
                  status === "CANCELLED" || status === "RETURN_REJECTED";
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
                  disabled={cancelling}
                  onClick={handleCancel}
                >
                  <XCircle size={15} />{" "}
                  {cancelling ? "Cancelling…" : "Cancel Order"}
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
