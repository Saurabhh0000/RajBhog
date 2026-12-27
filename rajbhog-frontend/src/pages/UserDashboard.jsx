import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  IndianRupee,
  LayoutGrid,
  Leaf,
  Package,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Ticket,
  Truck,
  XCircle,
} from "lucide-react";
import { getCategories } from "../api/public/categoryApi";
import { getBannerCoupons } from "../api/user/couponApi";
import { getMyOrders } from "../api/user/orderApi";
import PageLoader from "../components/PageLoader";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import harvestBanner from "../assets/dashboard/carousel-fresh-harvest.webp";
import dryFruitsBanner from "../assets/dashboard/carousel-dry-fruits.webp";
import pantryBanner from "../assets/dashboard/carousel-healthy-pantry.webp";
import wellnessBanner from "../assets/dashboard/carousel-wellness-morning.webp";
import "../styles/UserPortal.css";

const CAROUSEL_SLIDES = [
  {
    id: "fresh-harvest",
    image: harvestBanner,
    alt: "Fresh organic Indian vegetables, herbs, tomatoes, raw turmeric, and avocados in brass bowls",
    eyebrow: "Daily Harvest",
    titleStart: "Farm-Fresh Greens,",
    titleEm: "Delivered Pure",
    desc: "Hand-picked seasonal vegetables, leafy herbs, ginger, and raw turmeric sourced fresh for healthier everyday cooking.",
    cta: "Explore Fresh Essentials",
    tag: "Quality Checked",
    to: "/user/categories",
  },
  {
    id: "dry-fruits",
    image: dryFruitsBanner,
    alt: "Premium almonds, pistachios, walnuts, golden raisins, dates, and raw forest honey",
    eyebrow: "Immunity & Vitality",
    titleStart: "Royal Dry Fruits",
    titleEm: "& Raw Honey",
    desc: "Crisp almonds, emerald pistachios, walnut halves, saffron raisins, and golden forest honey packed for wholesome snacking.",
    cta: "Shop Dry Fruits",
    tag: "100% Natural",
    to: "/user/categories",
  },
  {
    id: "healthy-pantry",
    image: pantryBanner,
    alt: "Aged basmati rice, colorful dals, whole spices, and pure golden cow ghee in copper bowls",
    eyebrow: "Wholesome Staples",
    titleStart: "Heritage Grains,",
    titleEm: "Dals & Pure Ghee",
    desc: "Unpolished lentils, aromatic aged basmati, whole Indian spices, and golden ghee for nourishing family meals.",
    cta: "Stock Your Pantry",
    tag: "Zero Adulteration",
    to: "/user/categories",
  },
  {
    id: "morning-wellness",
    image: wellnessBanner,
    alt: "Saffron pistachio milk, ripe golden mango, ruby pomegranate, blueberries, kiwi, and honey yogurt",
    eyebrow: "Morning Rituals",
    titleStart: "Start Bright With",
    titleEm: "Natural Wellness",
    desc: "Juicy seasonal fruits, rich kesar badam milk, fresh curd, and wholesome breakfast essentials for every family morning.",
    cta: "Shop Wellness",
    tag: "Fresh Daily",
    to: "/user/categories",
  },
];

const RETURN_STATUSES = new Set([
  "RETURN_REQUESTED",
  "RETURN_APPROVED",
  "RETURN_REJECTED",
  "PICKUP_SCHEDULED",
  "RETURN_PICKED_UP",
  "QC_PASSED",
  "QC_FAILED",
]);

function statusTone(status = "") {
  const s = status.toUpperCase();
  if (s === "DELIVERED" || s === "RETURN_APPROVED" || s === "QC_PASSED") return "green";
  if (s === "CANCELLED" || s === "RETURN_REJECTED" || s === "QC_FAILED") return "rose";
  if (s === "RETURN_REQUESTED" || s === "PENDING" || s === "PLACED") return "amber";
  if (
    s === "CONFIRMED" ||
    s === "OUT_FOR_DELIVERY" ||
    s === "SHIPPED" ||
    s === "PICKUP_SCHEDULED"
  ) {
    return "sky";
  }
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

  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const touchStartX = useRef(null);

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

  useLiveUpdates(
    ["ORDER_PLACED", "ORDER_STATUS", "PAYMENT_UPDATED", "RETURN_REQUESTED", "QC_PASSED", "QC_FAILED"],
    () => {
      getMyOrders()
        .then((res) => setOrders(Array.isArray(res.data) ? res.data : []))
        .catch(() => {});
    },
  );

  useLiveUpdates(["COUPON_UPDATED"], () => {
    getBannerCoupons()
      .then((res) => setCoupons(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  });

  useEffect(() => {
    if (carouselPaused) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % CAROUSEL_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [carouselPaused]);

  const goPrevSlide = () => {
    setActiveSlide(
      (prev) => (prev - 1 + CAROUSEL_SLIDES.length) % CAROUSEL_SLIDES.length,
    );
  };

  const goNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % CAROUSEL_SLIDES.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current == null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 42) return;
    if (delta > 0) goPrevSlide();
    else goNextSlide();
  };

  const stats = useMemo(() => {
    const total = orders.length;
    const delivered = orders.filter((o) => o.orderStatus === "DELIVERED").length;
    const active = orders.filter(
      (o) =>
        o.orderStatus !== "DELIVERED" &&
        o.orderStatus !== "CANCELLED" &&
        !RETURN_STATUSES.has(String(o.orderStatus || "").toUpperCase()),
    ).length;
    const packed = orders.filter((o) => o.orderStatus === "PACKED").length;
    const onWay = orders.filter((o) => o.orderStatus === "OUT_FOR_DELIVERY").length;
    const returns = orders.filter((o) =>
      RETURN_STATUSES.has(String(o.orderStatus || "").toUpperCase()),
    ).length;
    const cancelled = orders.filter((o) => o.orderStatus === "CANCELLED").length;
    const spent = orders.reduce(
      (sum, o) => sum + Number(o.finalAmount || 0),
      0,
    );
    return { total, delivered, active, packed, onWay, returns, cancelled, spent };
  }, [orders]);

  const statusKpiCards = [
    {
      key: "delivered",
      label: "Delivered",
      value: stats.delivered,
      badge: "Done",
      desc: "Completed safely",
      tone: "green",
      Icon: CheckCircle2,
      to: "/user/orders?status=DELIVERED",
    },
    {
      key: "packed",
      label: "Packed",
      value: stats.packed,
      badge: "Ready",
      desc: "Packed at our store",
      tone: "amber",
      Icon: PackageCheck,
      to: "/user/orders?status=PACKED",
    },
    {
      key: "onWay",
      label: "Out for Delivery",
      value: stats.onWay,
      badge: "Live",
      desc: "On the way to you",
      tone: "sky",
      Icon: Truck,
      to: "/user/orders?status=OUT_FOR_DELIVERY",
    },
    {
      key: "returns",
      label: "Returns",
      value: stats.returns,
      badge: "24h Window",
      desc: "Returns & quality check",
      tone: "violet",
      Icon: RotateCcw,
      to: "/user/orders?status=RETURNS",
    },
    {
      key: "cancelled",
      label: "Cancelled",
      value: stats.cancelled,
      badge: "Closed",
      desc: "Cancelled orders",
      tone: "rose",
      Icon: XCircle,
      to: "/user/orders?status=CANCELLED",
    },
  ];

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
      {/* HERO GREETING */}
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

      {/* FEATURED HEALTHY CAROUSEL SLIDER */}
      <section
        className={`rup-carousel ${carouselPaused ? "is-paused" : ""}`}
        aria-roledescription="carousel"
        aria-label="Featured healthy essentials"
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
        onFocus={() => setCarouselPaused(true)}
        onBlur={() => setCarouselPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="rup-carousel-viewport">
          <div
            className="rup-carousel-track"
            style={{ transform: `translateX(-${activeSlide * 100}%)` }}
          >
            {CAROUSEL_SLIDES.map((slide, idx) => (
              <div
                key={slide.id}
                className={`rup-carousel-slide ${
                  idx === activeSlide ? "is-active" : ""
                }`}
                aria-hidden={idx !== activeSlide}
              >
                <img
                  src={slide.image}
                  alt={slide.alt}
                  className="rup-carousel-img"
                  loading={idx === 0 ? "eager" : "lazy"}
                />
                <div className="rup-carousel-scrim" aria-hidden="true" />
                <div className="rup-carousel-content">
                  <span className="rup-carousel-eyebrow">
                    <Leaf size={11} aria-hidden="true" />
                    <span>{slide.eyebrow}</span>
                  </span>
                  <h2 className="rup-carousel-title">
                    {slide.titleStart} <em>{slide.titleEm}</em>
                  </h2>
                  <p className="rup-carousel-desc">{slide.desc}</p>
                  <div className="rup-carousel-actions">
                    <button
                      type="button"
                      className="rup-btn-gold"
                      onClick={() => navigate(slide.to)}
                      tabIndex={idx === activeSlide ? 0 : -1}
                    >
                      <span>{slide.cta}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                    <span className="rup-carousel-tag">
                      <Sparkles size={12} aria-hidden="true" />
                      <span>{slide.tag}</span>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="rup-carousel-arrow is-prev"
            onClick={goPrevSlide}
            aria-label="Previous slide"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="rup-carousel-arrow is-next"
            onClick={goNextSlide}
            aria-label="Next slide"
          >
            <ChevronRight size={20} />
          </button>

          <div className="rup-carousel-controls">
            <div className="rup-carousel-dots" role="tablist" aria-label="Choose slide">
              {CAROUSEL_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeSlide}
                  aria-label={`Slide ${idx + 1}: ${slide.eyebrow}`}
                  className={`rup-carousel-dot ${
                    idx === activeSlide ? "is-active" : ""
                  }`}
                  onClick={() => setActiveSlide(idx)}
                >
                  {idx === activeSlide && (
                    <span
                      key={`${slide.id}-${activeSlide}`}
                      className="rup-carousel-dot-fill"
                    />
                  )}
                </button>
              ))}
            </div>

            <span className="rup-carousel-counter" aria-live="polite">
              <strong>0{activeSlide + 1}</strong> / 0{CAROUSEL_SLIDES.length}
            </span>
          </div>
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

      {/* 5 ORDER STATUS KPI CARDS */}
      <section className="rup-status-section" aria-label="Order status summary">
        <div className="rup-status-head">
          <h2>Order Journey</h2>
          <span>Tap any card to filter</span>
        </div>

        <div className="rup-status-kpi-grid">
          {statusKpiCards.map((card) => {
            const Icon = card.Icon;
            return (
              <button
                key={card.key}
                type="button"
                className={`rup-status-kpi tone-${card.tone}`}
                onClick={() => navigate(card.to)}
              >
                <div className="rup-status-kpi-top">
                  <span className="rup-status-kpi-ico" aria-hidden="true">
                    <Icon size={19} />
                  </span>
                  <span className="rup-status-kpi-badge">{card.badge}</span>
                </div>
                <div className="rup-status-kpi-val">
                  {card.value.toLocaleString("en-IN")}
                </div>
                <div className="rup-status-kpi-label">{card.label}</div>
                <div className="rup-status-kpi-foot">
                  <span>{card.desc}</span>
                  <ArrowRight size={13} className="rup-status-kpi-arrow" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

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
