import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Box,
  Check,
  Copy,
  IndianRupee,
  LayoutGrid,
  Package,
  ShoppingBag,
  Sparkles,
  Ticket,
  Truck,
} from "lucide-react";
import { getCategories } from "../api/public/categoryApi";
import { getBannerCoupons } from "../api/user/couponApi";
import { getMyOrders } from "../api/user/orderApi";
import PageLoader from "../components/PageLoader";
import "../styles/UserPortal.css";

function statusTone(status = "") {
  const s = status.toUpperCase();
  if (s === "DELIVERED" || s === "RETURN_APPROVED") return "green";
  if (s === "CANCELLED" || s === "RETURN_REJECTED") return "rose";
  if (s === "RETURN_REQUESTED" || s === "PENDING" || s === "PLACED") return "amber";
  if (s === "CONFIRMED" || s === "OUT_FOR_DELIVERY" || s === "SHIPPED") return "sky";
  return "maroon";
}

function fmtDate(str) {
  if (!str) return "—";
  return new Date(str).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatCouponValue(c) {
  if (!c || c.discountValue == null) return { value: "DEAL", unit: "OFFER" };
  const num = Number(c.discountValue);
  if (c.discountType === "PERCENTAGE") {
    return { value: `${num}%`, unit: "OFF" };
  }
  return { value: `₹${num}`, unit: "OFF" };
}

function formatExpiryShort(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export default function UserDashboard() {
  const navigate = useNavigate();
  const { profile } = useOutletContext() || {};

  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);

  useEffect(() => {
    let active = true;
    getCategories()
      .then((res) => {
        if (active) setCategories(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setCategories([]);
      })
      .finally(() => {
        if (active) setLoadingCategories(false);
      });

    getMyOrders()
      .then((res) => {
        if (active) setOrders(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setLoadingOrders(false);
      });

    getBannerCoupons()
      .then((res) => {
        if (active) setCoupons(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setCoupons([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = orders.length;
    const delivered = orders.filter((o) => o.orderStatus === "DELIVERED").length;
    const active = orders.filter(
      (o) => o.orderStatus !== "DELIVERED" && o.orderStatus !== "CANCELLED",
    ).length;
    const packed = orders.filter((o) => o.orderStatus === "PACKED").length;
    const onWay = orders.filter((o) => o.orderStatus === "OUT_FOR_DELIVERY").length;
    const returns = orders.filter((o) =>
      String(o.orderStatus || "").startsWith("RETURN_"),
    ).length;
    const cancelled = orders.filter((o) => o.orderStatus === "CANCELLED").length;
    const spent = orders.reduce(
      (sum, o) => sum + Number(o.finalAmount || 0),
      0,
    );
    return { total, delivered, active, packed, onWay, returns, cancelled, spent };
  }, [orders]);

  const handleCopyCoupon = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Copied code "${code}"`);
      setTimeout(() => setCopiedCode((p) => (p === code ? null : p)), 1800);
    } catch {
      toast.error("Could not copy coupon code");
    }
  };

  return (
    <div className="rup-page">
      {/* HERO */}
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Sparkles size={11} /> Member Portal
          </span>
          <h1 className="rup-title">
            Welcome back, <em>{profile?.fullName || "Friend"}</em>
          </h1>
          <p className="rup-sub">
            Track your deliveries, browse fresh local essentials, and apply
            exclusive RAJBHOG offers from one place.
          </p>
        </div>

        <div className="rup-hero-actions">
          <button
            type="button"
            className="rup-btn-gold"
            onClick={() => navigate("/user/categories")}
          >
            <ShoppingBag size={15} />
            <span>Shop Now</span>
          </button>
          <button
            type="button"
            className="rup-btn-ghost"
            onClick={() => navigate("/user/orders")}
          >
            <Package size={15} />
            <span>My Orders</span>
          </button>
        </div>
      </section>

      {/* PRIMARY STATS */}
      <section className="rup-stats">
        <div className="rup-stat">
          <span className="rup-stat-ico tone-maroon">
            <ShoppingBag size={20} />
          </span>
          <div className="rup-stat-body">
            <span className="rup-stat-label">Total Orders</span>
            <strong className="rup-stat-value">{stats.total}</strong>
          </div>
        </div>

        <div className="rup-stat">
          <span className="rup-stat-ico tone-amber">
            <Truck size={20} />
          </span>
          <div className="rup-stat-body">
            <span className="rup-stat-label">Active Orders</span>
            <strong className="rup-stat-value">{stats.active}</strong>
          </div>
        </div>

        <div className="rup-stat is-highlight">
          <span className="rup-stat-ico tone-gold">
            <IndianRupee size={20} />
          </span>
          <div className="rup-stat-body">
            <span className="rup-stat-label">Total Spent</span>
            <strong className="rup-stat-value">
              ₹{stats.spent.toLocaleString("en-IN")}
            </strong>
          </div>
        </div>
      </section>

      {/* STATUS SNAPSHOT */}
      <div className="rup-mini-grid">
        <span className="rup-mini-chip">
          Delivered <strong>{stats.delivered}</strong>
        </span>
        <span className="rup-mini-chip">
          Packed <strong>{stats.packed}</strong>
        </span>
        <span className="rup-mini-chip">
          Out for Delivery <strong>{stats.onWay}</strong>
        </span>
        <span className="rup-mini-chip">
          Returns <strong>{stats.returns}</strong>
        </span>
        <span className="rup-mini-chip">
          Cancelled <strong>{stats.cancelled}</strong>
        </span>
      </div>

      {/* COUPONS */}
      {coupons.length > 0 && (
        <section className="rup-panel">
          <div className="rup-section-head">
            <div className="rup-section-title">
              <span className="rup-section-ico">
                <Ticket size={18} />
              </span>
              <h2>Exclusive Offers</h2>
            </div>
            <span className="rup-badge tone-gold">
              <Sparkles size={11} /> {coupons.length}{" "}
              {coupons.length === 1 ? "offer" : "offers"} available
            </span>
          </div>
          <div className="rup-coupon-strip">
            {coupons.map((c) => {
              const badge = formatCouponValue(c);
              const exp = formatExpiryShort(c.expiryAt);
              const isCopied = copiedCode === c.code;
              return (
                <article key={c.id} className="rup-ticket">
                  <div className="rup-ticket-stub">
                    <span className="rup-ticket-val">{badge.value}</span>
                    <span className="rup-ticket-off">{badge.unit}</span>
                  </div>
                  <div className="rup-ticket-body">
                    <div>
                      <span className="rup-ticket-kicker">
                        <Sparkles size={10} /> RAJBHOG Exclusive
                      </span>
                      <p className="rup-ticket-title">
                        {c.bannerText || `Save big with code ${c.code} at checkout`}
                      </p>
                      {(Number(c.minOrderAmount) > 0 || exp) && (
                        <div className="rup-ticket-meta">
                          {Number(c.minOrderAmount) > 0 && (
                            <span className="rup-ticket-chip">
                              Min. ₹{Number(c.minOrderAmount).toLocaleString("en-IN")}
                            </span>
                          )}
                          {exp && (
                            <span className="rup-ticket-chip">Valid till {exp}</span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="rup-ticket-foot">
                      <button
                        type="button"
                        className={`rup-ticket-code ${isCopied ? "is-copied" : ""}`}
                        onClick={() => handleCopyCoupon(c.code)}
                      >
                        <span>{isCopied ? "COPIED" : c.code}</span>
                        {isCopied ? <Check size={13} /> : <Copy size={12} />}
                      </button>
                      <span className="rup-ticket-hint">
                        {isCopied ? "Apply at checkout" : "Tap to copy"}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* CATEGORIES */}
      <section className="rup-panel">
        <div className="rup-section-head">
          <div className="rup-section-title">
            <span className="rup-section-ico">
              <LayoutGrid size={18} />
            </span>
            <h2>Shop by Category</h2>
          </div>
          <button
            type="button"
            className="rup-link-btn"
            onClick={() => navigate("/user/categories")}
          >
            <span>View All</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {loadingCategories ? (
          <PageLoader compact message="Loading categories…" />
        ) : categories.length === 0 ? (
          <p style={{ color: "#766267", fontSize: "0.88rem" }}>
            No categories available right now.
          </p>
        ) : (
          <div className="rup-cat-grid">
            {categories.slice(0, 8).map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="rup-cat-card"
                onClick={() => navigate(`/user/category/${cat.slug}`)}
              >
                <div className="rup-cat-media">
                  {cat.imageUrl ? (
                    <img src={cat.imageUrl} alt={cat.name} loading="lazy" />
                  ) : (
                    <span className="rup-cat-fallback">
                      {(cat.name || "R").charAt(0)}
                    </span>
                  )}
                </div>
                <div className="rup-cat-body">
                  <strong>{cat.name}</strong>
                  <span>
                    <ArrowRight size={13} />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* RECENT ORDERS */}
      <section className="rup-panel">
        <div className="rup-section-head">
          <div className="rup-section-title">
            <span className="rup-section-ico">
              <Box size={18} />
            </span>
            <h2>Recent Orders</h2>
          </div>
          <button
            type="button"
            className="rup-link-btn"
            onClick={() => navigate("/user/orders")}
          >
            <span>All Orders</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {loadingOrders ? (
          <PageLoader compact message="Loading orders…" />
        ) : orders.length === 0 ? (
          <div className="rup-empty" style={{ border: "none", padding: "32px 12px" }}>
            <span className="rup-empty-ico">
              <ShoppingBag size={24} />
            </span>
            <h3>No orders yet</h3>
            <p>Browse our aisles and place your first RAJBHOG order.</p>
            <button
              type="button"
              className="rup-btn-primary"
              onClick={() => navigate("/user/categories")}
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <div className="rup-list">
            {orders.slice(0, 5).map((o) => (
              <div
                key={o.orderNumber}
                role="button"
                tabIndex={0}
                className="rup-row is-clickable"
                onClick={() => navigate(`/user/orders/${o.orderNumber}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") navigate(`/user/orders/${o.orderNumber}`);
                }}
              >
                <span className="rup-stat-ico tone-maroon">
                  <Package size={18} />
                </span>
                <div className="rup-row-main">
                  <div className="rup-row-title">#{o.orderNumber}</div>
                  <div className="rup-row-sub">Placed {fmtDate(o.createdAt)}</div>
                </div>
                <span className={`rup-badge tone-${statusTone(o.orderStatus)}`}>
                  {String(o.orderStatus || "").replace(/_/g, " ")}
                </span>
                <span className="rup-row-amt">
                  ₹{Number(o.finalAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
