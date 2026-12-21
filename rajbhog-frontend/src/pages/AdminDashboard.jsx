import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Box,
  CheckCircle2,
  Clock,
  CreditCard,
  Layers,
  MailOpen,
  MessageSquare,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Ticket,
  Truck,
  Users,
} from "lucide-react";
import { fetchAdminDashboard } from "../api/admin/adminDashboardApi";
import "../styles/AdminDashboard.css";

const PRIMARY_CARDS = [
  {
    key: "totalOrders",
    Icon: Box,
    label: "Total Orders",
    tag: "All time",
    desc: "Orders placed overall",
    tone: "maroon",
    to: "/admin/orders",
  },
  {
    key: "pendingOrders",
    Icon: Clock,
    label: "Pending Orders",
    tag: "Queue",
    desc: "Awaiting fulfilment",
    tone: "amber",
    to: "/admin/orders",
    alertIfPositive: true,
  },
  {
    key: "deliveredOrders",
    Icon: Truck,
    label: "Delivered Orders",
    tag: "Done",
    desc: "Successfully delivered",
    tone: "green",
    to: "/admin/orders",
  },
  {
    key: "totalProducts",
    Icon: Store,
    label: "Products",
    tag: "Catalog",
    desc: "Active product listings",
    tone: "indigo",
    to: "/admin/products",
  },
];

const SECONDARY_CARDS = [
  {
    key: "totalUsers",
    Icon: Users,
    label: "Customers",
    desc: "Registered accounts",
    tone: "slate",
  },
  {
    key: "totalAdmins",
    Icon: ShieldCheck,
    label: "Admins",
    desc: "Staff accounts",
    tone: "violet",
  },
  {
    key: "outOfStockVariants",
    Icon: Ban,
    label: "Out of Stock",
    desc: "Needs restock",
    tone: "rose",
    to: "/admin/products",
    alertIfPositive: true,
  },
  {
    key: "openContacts",
    Icon: MailOpen,
    label: "Open Contacts",
    desc: "Unresolved tickets",
    tone: "amber",
    to: "/admin/contacts",
    alertIfPositive: true,
  },
  {
    key: "pendingReviews",
    Icon: Star,
    label: "Pending Reviews",
    desc: "To moderate",
    tone: "pink",
    to: "/admin/reviews",
    alertIfPositive: true,
  },
];

const QUICK_ACTIONS = [
  {
    label: "Manage Orders",
    sub: "Process & update status",
    Icon: Box,
    to: "/admin/orders",
    tone: "maroon",
  },
  {
    label: "Products",
    sub: "Add stock & variants",
    Icon: Package,
    to: "/admin/products",
    tone: "green",
  },
  {
    label: "Categories",
    sub: "Organize store aisles",
    Icon: Layers,
    to: "/admin/categories",
    tone: "amber",
  },
  {
    label: "Payments",
    sub: "Review transactions",
    Icon: CreditCard,
    to: "/admin/payments",
    tone: "indigo",
  },
  {
    label: "Coupons",
    sub: "Create store offers",
    Icon: Ticket,
    to: "/admin/coupons",
    tone: "violet",
  },
  {
    label: "Support Inbox",
    sub: "Reply to enquiries",
    Icon: MessageSquare,
    to: "/admin/contacts",
    tone: "rose",
  },
];

function formatNum(val) {
  return val == null ? "—" : Number(val).toLocaleString("en-IN");
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadData = useCallback((isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(false);

    fetchAdminDashboard()
      .then((res) => {
        setStats(res.data);
        setLastUpdated(new Date());
      })
      .catch((err) => {
        console.error("Dashboard API error:", err);
        setError(true);
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminDashboard()
      .then((res) => {
        if (!active) return;
        setStats(res.data);
        setLastUpdated(new Date());
      })
      .catch((err) => {
        console.error("Dashboard API error:", err);
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  /* Derived analytics strictly from real API stats */
  const totalOrders = Number(stats?.totalOrders || 0);
  const pendingOrders = Number(stats?.pendingOrders || 0);
  const deliveredOrders = Number(stats?.deliveredOrders || 0);
  const outOfStock = Number(stats?.outOfStockVariants || 0);
  const openContacts = Number(stats?.openContacts || 0);
  const pendingReviews = Number(stats?.pendingReviews || 0);

  const deliveryRate =
    totalOrders > 0 ? Math.round((deliveredOrders / totalOrders) * 100) : 0;
  const pendingRate =
    totalOrders > 0 ? Math.round((pendingOrders / totalOrders) * 100) : 0;
  const otherOrders = Math.max(0, totalOrders - deliveredOrders - pendingOrders);
  const otherRate =
    totalOrders > 0 ? Math.max(0, 100 - deliveryRate - pendingRate) : 0;

  const actionItems = [
    { count: pendingOrders, label: "pending orders", to: "/admin/orders", tone: "amber" },
    { count: outOfStock, label: "out-of-stock variants", to: "/admin/products", tone: "rose" },
    { count: openContacts, label: "open tickets", to: "/admin/contacts", tone: "maroon" },
    { count: pendingReviews, label: "pending reviews", to: "/admin/reviews", tone: "violet" },
  ].filter((a) => a.count > 0);

  const updatedLabel = lastUpdated
    ? lastUpdated.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className="rad-page">
      <div className="rad-container">
        {/* ══ COMMAND HERO HEADER ══ */}
        <header className="rad-hero">
          <div className="rad-hero-left">
            <span className="rad-eyebrow">
              <Sparkles size={11} />
              <span>Control Center</span>
            </span>
            <h1 className="rad-title">
              Admin <em>Dashboard</em>
            </h1>
            <p className="rad-sub">
              Real-time overview of orders, catalog stock, customers and support
              queues.
            </p>
          </div>

          <div className="rad-hero-right">
            <span className="rad-live-pill">
              <span className="rad-live-dot" aria-hidden="true" />
              <span>{updatedLabel ? `Live · ${updatedLabel}` : "Live Overview"}</span>
            </span>

            <button
              type="button"
              className="rad-refresh-btn"
              onClick={() => loadData(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw
                size={14}
                className={refreshing ? "rad-spin" : ""}
                aria-hidden="true"
              />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
          </div>
        </header>

        {/* ══ LOADING SKELETON ══ */}
        {loading ? (
          <div className="rad-skel-wrap" aria-label="Loading dashboard">
            <div className="rad-primary-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rad-skel-card" />
              ))}
            </div>
            <div className="rad-secondary-grid">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="rad-skel-card rad-skel-card--sm" />
              ))}
            </div>
          </div>
        ) : error || !stats ? (
          <div className="rad-error-card" role="alert">
            <span className="rad-error-icon" aria-hidden="true">
              <AlertTriangle size={28} />
            </span>
            <h2>Unable to load dashboard data</h2>
            <p>
              Please check your connection or backend status and try refreshing.
            </p>
            <button
              type="button"
              className="rad-retry-btn"
              onClick={() => loadData(false)}
            >
              <RefreshCw size={15} />
              <span>Try Again</span>
            </button>
          </div>
        ) : (
          <>
            {/* ══ ATTENTION STRIP ══ */}
            <section className="rad-attention" aria-label="Action summary">
              {actionItems.length > 0 ? (
                <div className="rad-attention-scroll">
                  <span className="rad-attention-label">Needs attention:</span>
                  {actionItems.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      className={`rad-alert-pill rad-tone-pill--${item.tone}`}
                    >
                      <strong>{item.count}</strong>
                      <span>{item.label}</span>
                      <ArrowRight size={12} />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rad-all-clear">
                  <CheckCircle2 size={16} />
                  <span>All caught up — no pending orders, tickets or stock alerts.</span>
                </div>
              )}
            </section>

            {/* ══ PRIMARY KPI CARDS ══ */}
            <section className="rad-section">
              <div className="rad-sec-head">
                <h2>Store Performance</h2>
                <span>Key metrics</span>
              </div>

              <div className="rad-primary-grid">
                {PRIMARY_CARDS.map((card) => {
                  const Icon = card.Icon;
                  const val = Number(stats[card.key] || 0);
                  const isAlert = card.alertIfPositive && val > 0;
                  return (
                    <Link
                      key={card.key}
                      to={card.to}
                      className={`rad-kpi-card rad-tone--${card.tone}`}
                    >
                      <div className="rad-kpi-top">
                        <span className="rad-kpi-icon" aria-hidden="true">
                          <Icon size={19} />
                        </span>
                        <span
                          className={`rad-kpi-tag ${
                            isAlert ? "is-alert" : ""
                          }`}
                        >
                          {isAlert ? "Action" : card.tag}
                        </span>
                      </div>

                      <div className="rad-kpi-val">
                        {formatNum(stats[card.key])}
                      </div>
                      <div className="rad-kpi-label">{card.label}</div>
                      <div className="rad-kpi-foot">
                        <span>{card.desc}</span>
                        <ArrowRight size={13} className="rad-kpi-arrow" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* ══ SECONDARY METRICS ══ */}
            <section className="rad-section">
              <div className="rad-sec-head">
                <h2>People &amp; Operations</h2>
                <span>Live counts</span>
              </div>

              <div className="rad-secondary-grid">
                {SECONDARY_CARDS.map((card) => {
                  const Icon = card.Icon;
                  const val = Number(stats[card.key] || 0);
                  const isAlert = card.alertIfPositive && val > 0;
                  const body = (
                    <>
                      <div className="rad-mini-top">
                        <span className="rad-mini-icon" aria-hidden="true">
                          <Icon size={16} />
                        </span>
                        {isAlert && <span className="rad-mini-dot" />}
                      </div>
                      <div className="rad-mini-val">
                        {formatNum(stats[card.key])}
                      </div>
                      <div className="rad-mini-label">{card.label}</div>
                      <div className="rad-mini-desc">{card.desc}</div>
                    </>
                  );

                  return card.to ? (
                    <Link
                      key={card.key}
                      to={card.to}
                      className={`rad-mini-card rad-tone--${card.tone}`}
                    >
                      {body}
                    </Link>
                  ) : (
                    <div
                      key={card.key}
                      className={`rad-mini-card rad-mini-card--static rad-tone--${card.tone}`}
                    >
                      {body}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ══ INSIGHTS: FULFILMENT & QUEUE HEALTH ══ */}
            <section className="rad-insights">
              {/* Order Fulfilment Breakdown */}
              <div className="rad-panel">
                <div className="rad-panel-head">
                  <div>
                    <h3>Order Fulfilment</h3>
                    <p>Breakdown of all {formatNum(totalOrders)} orders</p>
                  </div>
                  <Link to="/admin/orders" className="rad-panel-link">
                    Orders <ArrowRight size={13} />
                  </Link>
                </div>

                <div className="rad-progress-stack" aria-label="Order breakdown">
                  <div
                    className="rad-seg rad-seg--green"
                    style={{ width: `${deliveryRate}%` }}
                  />
                  <div
                    className="rad-seg rad-seg--amber"
                    style={{ width: `${pendingRate}%` }}
                  />
                  <div
                    className="rad-seg rad-seg--maroon"
                    style={{ width: `${otherRate}%` }}
                  />
                </div>

                <div className="rad-legend">
                  <div className="rad-legend-row">
                    <span className="rad-leg-name">
                      <span className="rad-swatch rad-swatch--green" />
                      Delivered
                    </span>
                    <span className="rad-leg-stat">
                      <strong>{formatNum(deliveredOrders)}</strong> ({deliveryRate}%)
                    </span>
                  </div>
                  <div className="rad-legend-row">
                    <span className="rad-leg-name">
                      <span className="rad-swatch rad-swatch--amber" />
                      Pending
                    </span>
                    <span className="rad-leg-stat">
                      <strong>{formatNum(pendingOrders)}</strong> ({pendingRate}%)
                    </span>
                  </div>
                  <div className="rad-legend-row">
                    <span className="rad-leg-name">
                      <span className="rad-swatch rad-swatch--maroon" />
                      Other statuses
                    </span>
                    <span className="rad-leg-stat">
                      <strong>{formatNum(otherOrders)}</strong> ({otherRate}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Queue & Store Health */}
              <div className="rad-panel">
                <div className="rad-panel-head">
                  <div>
                    <h3>Queue Health</h3>
                    <p>Items waiting for admin action</p>
                  </div>
                </div>

                <div className="rad-health-list">
                  <Link to="/admin/products" className="rad-health-row">
                    <span className="rad-health-ico rad-tone-ico--rose">
                      <Ban size={15} />
                    </span>
                    <div className="rad-health-body">
                      <strong>Out of Stock Variants</strong>
                      <span>Restock to avoid missed sales</span>
                    </div>
                    <span
                      className={`rad-health-count ${
                        outOfStock > 0 ? "is-alert" : ""
                      }`}
                    >
                      {formatNum(outOfStock)}
                    </span>
                  </Link>

                  <Link to="/admin/contacts" className="rad-health-row">
                    <span className="rad-health-ico rad-tone-ico--amber">
                      <MailOpen size={15} />
                    </span>
                    <div className="rad-health-body">
                      <strong>Open Contact Tickets</strong>
                      <span>Customer enquiries awaiting reply</span>
                    </div>
                    <span
                      className={`rad-health-count ${
                        openContacts > 0 ? "is-alert" : ""
                      }`}
                    >
                      {formatNum(openContacts)}
                    </span>
                  </Link>

                  <Link to="/admin/reviews" className="rad-health-row">
                    <span className="rad-health-ico rad-tone-ico--violet">
                      <Star size={15} />
                    </span>
                    <div className="rad-health-body">
                      <strong>Reviews to Moderate</strong>
                      <span>Approve genuine customer feedback</span>
                    </div>
                    <span
                      className={`rad-health-count ${
                        pendingReviews > 0 ? "is-alert" : ""
                      }`}
                    >
                      {formatNum(pendingReviews)}
                    </span>
                  </Link>
                </div>
              </div>
            </section>

            {/* ══ QUICK ACTIONS ══ */}
            <section className="rad-section">
              <div className="rad-sec-head">
                <h2>Quick Actions</h2>
                <span>Shortcuts</span>
              </div>

              <div className="rad-actions-grid">
                {QUICK_ACTIONS.map((item) => {
                  const Icon = item.Icon;
                  return (
                    <Link
                      key={item.label}
                      to={item.to}
                      className={`rad-action-card rad-tone--${item.tone}`}
                    >
                      <span className="rad-action-icon" aria-hidden="true">
                        <Icon size={17} />
                      </span>
                      <div className="rad-action-body">
                        <strong>{item.label}</strong>
                        <span>{item.sub}</span>
                      </div>
                      <ArrowRight size={14} className="rad-action-arrow" />
                    </Link>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
