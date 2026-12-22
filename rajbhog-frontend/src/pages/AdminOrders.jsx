import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowUpDown,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Copy,
  CreditCard,
  Hash,
  IndianRupee,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import {
  fetchAllOrders,
  updateOrderStatus,
  updatePaymentStatus,
} from "../api/admin/adminOrderApi";
import "../styles/AdminOrders.css";

const ORDER_STATUSES = [
  { key: "PLACED", label: "Placed", icon: Clock, tone: "amber" },
  { key: "CONFIRMED", label: "Confirmed", icon: ClipboardCheck, tone: "indigo" },
  { key: "PACKED", label: "Packed", icon: Box, tone: "orange" },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery", icon: Truck, tone: "sky" },
  { key: "DELIVERED", label: "Delivered", icon: CheckCircle2, tone: "green" },
  { key: "CANCELLED", label: "Cancelled", icon: XCircle, tone: "rose" },
  {
    key: "RETURN_REQUESTED",
    label: "Return Requested",
    icon: RotateCcw,
    tone: "violet",
  },
  {
    key: "RETURN_APPROVED",
    label: "Return Approved",
    icon: CheckCircle2,
    tone: "emerald",
  },
  {
    key: "RETURN_REJECTED",
    label: "Return Rejected",
    icon: XCircle,
    tone: "slate",
  },
];

const STATUS_MAP = Object.fromEntries(ORDER_STATUSES.map((s) => [s.key, s]));

const PAYMENT_FILTER_OPTIONS = [
  { value: "ALL", label: "All Payments" },
  { value: "PENDING", label: "Pending" },
  { value: "PAID", label: "Paid" },
  { value: "REFUNDED", label: "Refunded" },
];

const SORT_OPTIONS = [
  { value: "default", label: "Latest First" },
  { value: "amt-desc", label: "Amount (High → Low)" },
  { value: "amt-asc", label: "Amount (Low → High)" },
];

const IN_PROGRESS_KEYS = new Set([
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "OUT_FOR_DELIVERY",
]);

const RETURN_KEYS = new Set([
  "RETURN_REQUESTED",
  "RETURN_APPROVED",
  "RETURN_REJECTED",
]);

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("default");
  const [viewMode, setViewMode] = useState("grid");

  const [busyOrder, setBusyOrder] = useState(null);
  const [busyPayment, setBusyPayment] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  /* Initial load */
  useEffect(() => {
    let active = true;
    fetchAllOrders()
      .then((res) => {
        if (active) setOrders(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load orders");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshOrders = async () => {
    try {
      setRefreshing(true);
      const res = await fetchAllOrders();
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error("Failed to refresh orders");
    } finally {
      setRefreshing(false);
    }
  };

  /* Stats & counts */
  const stats = useMemo(() => {
    const counts = {};
    for (const s of ORDER_STATUSES) counts[s.key] = 0;
    let totalRevenue = 0;
    let inProgress = 0;
    let returnsAndCancelled = 0;

    for (const o of orders) {
      counts[o.orderStatus] = (counts[o.orderStatus] || 0) + 1;
      if (o.orderStatus !== "CANCELLED") {
        totalRevenue += Number(o.finalAmount || 0);
      }
      if (IN_PROGRESS_KEYS.has(o.orderStatus)) inProgress += 1;
      if (o.orderStatus === "CANCELLED" || RETURN_KEYS.has(o.orderStatus)) {
        returnsAndCancelled += 1;
      }
    }

    return {
      total: orders.length,
      totalRevenue,
      inProgress,
      delivered: counts.DELIVERED || 0,
      returnsAndCancelled,
      returnRequested: counts.RETURN_REQUESTED || 0,
      counts,
    };
  }, [orders]);

  /* Filtered & sorted */
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      const matchSearch =
        !q ||
        (o.orderNumber || "").toLowerCase().includes(q) ||
        (o.customerEmail || "").toLowerCase().includes(q);
      const matchOrder =
        orderFilter === "ALL" ||
        (orderFilter === "IN_PROGRESS" && IN_PROGRESS_KEYS.has(o.orderStatus)) ||
        (orderFilter === "RETURNS_CANCELLED" &&
          (o.orderStatus === "CANCELLED" || RETURN_KEYS.has(o.orderStatus))) ||
        o.orderStatus === orderFilter;
      const matchPayment =
        paymentFilter === "ALL" || o.paymentStatus === paymentFilter;
      return matchSearch && matchOrder && matchPayment;
    });

    if (sortBy === "amt-desc") {
      return [...list].sort(
        (a, b) => Number(b.finalAmount || 0) - Number(a.finalAmount || 0),
      );
    }
    if (sortBy === "amt-asc") {
      return [...list].sort(
        (a, b) => Number(a.finalAmount || 0) - Number(b.finalAmount || 0),
      );
    }
    return list;
  }, [orders, search, orderFilter, paymentFilter, sortBy]);

  /* Actions */
  const handleOrderStatus = async (orderNumber, status) => {
    try {
      setBusyOrder(orderNumber);
      await updateOrderStatus(orderNumber, status);
      toast.success(
        `Order #${orderNumber} → ${STATUS_MAP[status]?.label || status}`,
      );
      await refreshOrders();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Action not allowed");
    } finally {
      setBusyOrder(null);
    }
  };

  const handlePaymentStatus = async (orderNumber, status) => {
    try {
      setBusyPayment(orderNumber);
      await updatePaymentStatus(orderNumber, status);
      toast.success(`Payment marked as ${status}`);
      await refreshOrders();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Action not allowed");
    } finally {
      setBusyPayment(null);
    }
  };

  const handleCopyOrderNo = async (orderNumber) => {
    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopiedId(orderNumber);
      toast.success(`Copied #${orderNumber}`);
      setTimeout(
        () => setCopiedId((prev) => (prev === orderNumber ? null : prev)),
        1800,
      );
    } catch {
      toast.error("Could not copy order number");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setOrderFilter("ALL");
    setPaymentFilter("ALL");
    setSortBy("default");
  };

  const hasFilters =
    search.trim().length > 0 ||
    orderFilter !== "ALL" ||
    paymentFilter !== "ALL" ||
    sortBy !== "default";

  return (
    <div className="rao-page">
      <div className="rao-container">
        {/* ══ COMMAND HERO ══ */}
        <section className="rao-hero">
          <div className="rao-hero-left">
            <span className="rao-eyebrow">
              <Sparkles size={11} /> Fulfillment Center
            </span>
            <h1 className="rao-title">
              Order <em>Management</em>
            </h1>
            <p className="rao-sub">
              Track live customer orders, move fulfillment stages, handle return
              requests, and reconcile payments seamlessly.
            </p>
          </div>

          <div className="rao-hero-right">
            <div className="rao-rev-chip">
              <span>Net Revenue</span>
              <strong>
                ₹{stats.totalRevenue.toLocaleString("en-IN")}
              </strong>
            </div>
            <button
              type="button"
              className="rao-btn-ghost"
              onClick={refreshOrders}
              disabled={refreshing || loading}
            >
              <RefreshCw size={15} className={refreshing ? "rao-spin" : ""} />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
          </div>
        </section>

        {/* ══ PRIMARY KPI SUMMARY ══ */}
        <section className="rao-kpis" aria-label="Order metrics">
          <button
            type="button"
            className={`rao-kpi ${orderFilter === "ALL" ? "is-selected" : ""}`}
            onClick={() => setOrderFilter("ALL")}
          >
            <span className="rao-kpi-icon tone-maroon">
              <Package size={19} />
            </span>
            <span className="rao-kpi-body">
              <span className="rao-kpi-label">Total Orders</span>
              <strong className="rao-kpi-value">{stats.total}</strong>
              <span className="rao-kpi-hint">All customer orders</span>
            </span>
          </button>

          <button
            type="button"
            className={`rao-kpi ${orderFilter === "IN_PROGRESS" ? "is-selected" : ""}`}
            onClick={() => setOrderFilter("IN_PROGRESS")}
          >
            <span className="rao-kpi-icon tone-amber">
              <Truck size={19} />
            </span>
            <span className="rao-kpi-body">
              <span className="rao-kpi-label">In Progress</span>
              <strong className="rao-kpi-value">{stats.inProgress}</strong>
              <span className="rao-kpi-hint">Placed to out for delivery</span>
            </span>
          </button>

          <button
            type="button"
            className={`rao-kpi ${orderFilter === "DELIVERED" ? "is-selected" : ""}`}
            onClick={() => setOrderFilter("DELIVERED")}
          >
            <span className="rao-kpi-icon tone-green">
              <CheckCircle2 size={19} />
            </span>
            <span className="rao-kpi-body">
              <span className="rao-kpi-label">Delivered</span>
              <strong className="rao-kpi-value">{stats.delivered}</strong>
              <span className="rao-kpi-hint">Completed fulfillments</span>
            </span>
          </button>

          <button
            type="button"
            className={`rao-kpi ${
              orderFilter === "RETURNS_CANCELLED" ? "is-selected" : ""
            }`}
            onClick={() => setOrderFilter("RETURNS_CANCELLED")}
          >
            <span className="rao-kpi-icon tone-rose">
              <RotateCcw size={19} />
            </span>
            <span className="rao-kpi-body">
              <span className="rao-kpi-label">Returns &amp; Cancelled</span>
              <strong className="rao-kpi-value">
                {stats.returnsAndCancelled}
              </strong>
              <span className="rao-kpi-hint">
                {stats.returnRequested > 0
                  ? `${stats.returnRequested} awaiting review`
                  : "No pending returns"}
              </span>
            </span>
          </button>

          <div className="rao-kpi is-revenue">
            <span className="rao-kpi-icon tone-gold">
              <IndianRupee size={19} />
            </span>
            <span className="rao-kpi-body">
              <span className="rao-kpi-label">Active Revenue</span>
              <strong className="rao-kpi-value">
                ₹{stats.totalRevenue.toLocaleString("en-IN")}
              </strong>
              <span className="rao-kpi-hint">Excludes cancelled orders</span>
            </span>
          </div>
        </section>

        {/* ══ STATUS STRIP (scrollable on mobile) ══ */}
        <section className="rao-status-strip" aria-label="Filter by status">
          <button
            type="button"
            className={`rao-chip ${orderFilter === "ALL" ? "is-active" : ""}`}
            onClick={() => setOrderFilter("ALL")}
          >
            <span>All</span>
            <span className="rao-chip-count">{stats.total}</span>
          </button>
          {ORDER_STATUSES.map((s) => (
            <button
              key={s.key}
              type="button"
              className={`rao-chip tone-${s.tone} ${
                orderFilter === s.key ? "is-active" : ""
              }`}
              onClick={() => setOrderFilter(s.key)}
            >
              <i className="rao-chip-dot" />
              <span>{s.label}</span>
              <span className="rao-chip-count">{stats.counts[s.key] || 0}</span>
            </button>
          ))}
        </section>

        {/* ══ TOOLBAR ══ */}
        <section className="rao-toolbar">
          <div className="rao-search">
            <Search size={16} className="rao-search-icon" />
            <input
              type="text"
              placeholder="Search order number or customer email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search orders"
            />
            {search && (
              <button
                type="button"
                className="rao-search-clear"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="rao-toolbar-right">
            <SelectMenu
              icon={CreditCard}
              value={paymentFilter}
              options={PAYMENT_FILTER_OPTIONS}
              onChange={setPaymentFilter}
              ariaLabel="Filter by payment status"
              minWidth={158}
            />

            <SelectMenu
              icon={ArrowUpDown}
              value={sortBy}
              options={SORT_OPTIONS}
              onChange={setSortBy}
              ariaLabel="Sort orders"
              minWidth={172}
            />

            <div className="rao-view-toggle" aria-label="View mode">
              <button
                type="button"
                className={`rao-view-btn ${viewMode === "grid" ? "is-active" : ""}`}
                onClick={() => setViewMode("grid")}
                title="Grid view"
                aria-label="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`rao-view-btn ${viewMode === "list" ? "is-active" : ""}`}
                onClick={() => setViewMode("list")}
                title="Table view"
                aria-label="Table view"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </section>

        {/* Meta Bar */}
        {!loading && (
          <div className="rao-meta-bar">
            <span>
              Showing <strong>{filtered.length}</strong> of{" "}
              <strong>{stats.total}</strong> orders
            </span>
            {hasFilters && (
              <button
                type="button"
                className="rao-reset-link"
                onClick={clearFilters}
              >
                <RotateCcw size={12} /> Reset filters
              </button>
            )}
          </div>
        )}

        {/* ══ CONTENT ══ */}
        {loading ? (
          <div className="rao-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rao-skeleton-card">
                <div className="rao-skel-head" />
                <div className="rao-skel-body">
                  <div className="rao-skel-line is-lg" />
                  <div className="rao-skel-line is-sm" />
                  <div className="rao-skel-line is-md" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rao-empty">
            <span className="rao-empty-icon">
              <Package size={28} />
            </span>
            <h3>No orders found</h3>
            <p>
              {hasFilters
                ? "Try adjusting your search or status filter."
                : "New customer orders will appear here automatically."}
            </p>
            {hasFilters && (
              <button
                type="button"
                className="rao-btn-outline"
                onClick={clearFilters}
              >
                <RotateCcw size={14} /> Clear filters
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="rao-grid">
            {filtered.map((o) => (
              <OrderCard
                key={o.orderNumber}
                order={o}
                copied={copiedId === o.orderNumber}
                busyOrder={busyOrder === o.orderNumber}
                busyPayment={busyPayment === o.orderNumber}
                onCopy={() => handleCopyOrderNo(o.orderNumber)}
                onStatusChange={handleOrderStatus}
                onPaymentChange={handlePaymentStatus}
              />
            ))}
          </div>
        ) : (
          <div className="rao-table-wrap">
            <div className="rao-table-scroll">
              <table className="rao-table">
                <thead>
                  <tr>
                    <th>Order No.</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Update Status</th>
                    <th>Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o) => (
                    <OrderRow
                      key={o.orderNumber}
                      order={o}
                      copied={copiedId === o.orderNumber}
                      busyOrder={busyOrder === o.orderNumber}
                      busyPayment={busyPayment === o.orderNumber}
                      onCopy={() => handleCopyOrderNo(o.orderNumber)}
                      onStatusChange={handleOrderStatus}
                      onPaymentChange={handlePaymentStatus}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rao-mobile-cards">
              {filtered.map((o) => (
                <OrderCard
                  key={o.orderNumber}
                  order={o}
                  copied={copiedId === o.orderNumber}
                  busyOrder={busyOrder === o.orderNumber}
                  busyPayment={busyPayment === o.orderNumber}
                  onCopy={() => handleCopyOrderNo(o.orderNumber)}
                  onStatusChange={handleOrderStatus}
                  onPaymentChange={handlePaymentStatus}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ══ ORDER CARD ══ */
function OrderCard({
  order: o,
  copied,
  busyOrder,
  busyPayment,
  onCopy,
  onStatusChange,
  onPaymentChange,
}) {
  const [openMenu, setOpenMenu] = useState(false);
  const cfg = STATUS_MAP[o.orderStatus] || ORDER_STATUSES[0];
  const StatusIcon = cfg.icon;
  const payKey = (o.paymentStatus || "PENDING").toLowerCase();
  const nextPay = o.paymentStatus === "PAID" ? "REFUNDED" : "PAID";
  const payLabel = o.paymentStatus === "PAID" ? "Refund" : "Mark Paid";

  return (
    <article className={`rao-card tone-${cfg.tone} ${openMenu ? "is-dropdown-open" : ""}`}>
      <div className="rao-card-head">
        <button
          type="button"
          className="rao-order-id"
          onClick={onCopy}
          title="Copy order number"
        >
          <Hash size={13} />
          <span>{o.orderNumber}</span>
          {copied ? <Check size={12} /> : <Copy size={11} className="rao-copy-ico" />}
        </button>

        <span className={`rao-badge tone-${cfg.tone}`}>
          <StatusIcon size={12} />
          <span>{cfg.label}</span>
        </span>
      </div>

      <div className="rao-card-body">
        <div className="rao-info-row">
          <span className="rao-info-ico">
            <Mail size={14} />
          </span>
          <div className="rao-info-text">
            <small>Customer</small>
            <span title={o.customerEmail}>{o.customerEmail}</span>
          </div>
        </div>

        <div className="rao-meta-split">
          <div className="rao-info-row">
            <span className="rao-info-ico is-amt">
              <IndianRupee size={14} />
            </span>
            <div className="rao-info-text">
              <small>Amount</small>
              <strong className="rao-amt">
                ₹{Number(o.finalAmount || 0).toLocaleString("en-IN")}
              </strong>
            </div>
          </div>

          <span className={`rao-pay-pill is-${payKey}`}>
            <i /> {o.paymentStatus}
          </span>
        </div>
      </div>

      {o.orderStatus === "RETURN_REQUESTED" && (
        <div className="rao-return-strip">
          <span>Return review needed</span>
          <div className="rao-return-btns">
            <button
              type="button"
              className="rao-ret-btn is-approve"
              disabled={busyOrder}
              onClick={() => onStatusChange(o.orderNumber, "RETURN_APPROVED")}
            >
              Approve
            </button>
            <button
              type="button"
              className="rao-ret-btn is-reject"
              disabled={busyOrder}
              onClick={() => onStatusChange(o.orderNumber, "RETURN_REJECTED")}
            >
              Reject
            </button>
          </div>
        </div>
      )}

      <div className="rao-card-foot">
        <div className="rao-card-sel">
          <StatusDropdown
            value={o.orderStatus}
            disabled={busyOrder}
            onOpenChange={setOpenMenu}
            onChange={(next) => onStatusChange(o.orderNumber, next)}
          />
        </div>

        <button
          type="button"
          className={`rao-pay-btn is-${payKey}`}
          disabled={busyPayment}
          onClick={() => onPaymentChange(o.orderNumber, nextPay)}
        >
          {busyPayment ? (
            <Loader2 size={13} className="rao-spin" />
          ) : (
            <CreditCard size={13} />
          )}
          <span>{payLabel}</span>
        </button>
      </div>
    </article>
  );
}

/* ══ TABLE ROW (exact 6 columns matching <thead>) ══ */
function OrderRow({
  order: o,
  copied,
  busyOrder,
  busyPayment,
  onCopy,
  onStatusChange,
  onPaymentChange,
}) {
  const [openMenu, setOpenMenu] = useState(false);
  const cfg = STATUS_MAP[o.orderStatus] || ORDER_STATUSES[0];
  const StatusIcon = cfg.icon;
  const payKey = (o.paymentStatus || "PENDING").toLowerCase();
  const nextPay = o.paymentStatus === "PAID" ? "REFUNDED" : "PAID";
  const payLabel = o.paymentStatus === "PAID" ? "Refund" : "Mark Paid";

  return (
    <tr className={`rao-tr ${openMenu ? "is-dropdown-open" : ""}`}>
      <td>
        <button
          type="button"
          className="rao-order-id is-table"
          onClick={onCopy}
          title="Copy order number"
        >
          <Hash size={13} />
          <span>{o.orderNumber}</span>
          {copied ? <Check size={12} /> : <Copy size={11} className="rao-copy-ico" />}
        </button>
      </td>

      <td>
        <span className="rao-td-email" title={o.customerEmail}>
          {o.customerEmail}
        </span>
      </td>

      <td>
        <strong className="rao-amt">
          ₹{Number(o.finalAmount || 0).toLocaleString("en-IN")}
        </strong>
      </td>

      <td>
        <span className={`rao-badge tone-${cfg.tone}`}>
          <StatusIcon size={12} />
          <span>{cfg.label}</span>
        </span>
      </td>

      <td>
        <div className="rao-td-actions">
          <StatusDropdown
            value={o.orderStatus}
            disabled={busyOrder}
            compact
            onOpenChange={setOpenMenu}
            onChange={(next) => onStatusChange(o.orderNumber, next)}
          />
          {o.orderStatus === "RETURN_REQUESTED" && (
            <div className="rao-return-btns is-inline">
              <button
                type="button"
                className="rao-ret-btn is-approve"
                disabled={busyOrder}
                onClick={() => onStatusChange(o.orderNumber, "RETURN_APPROVED")}
              >
                Approve
              </button>
              <button
                type="button"
                className="rao-ret-btn is-reject"
                disabled={busyOrder}
                onClick={() => onStatusChange(o.orderNumber, "RETURN_REJECTED")}
              >
                Reject
              </button>
            </div>
          )}
        </div>
      </td>

      <td>
        <div className="rao-td-pay">
          <span className={`rao-pay-pill is-${payKey}`}>
            <i /> {o.paymentStatus}
          </span>
          <button
            type="button"
            className={`rao-pay-btn is-${payKey} is-compact`}
            disabled={busyPayment}
            onClick={() => onPaymentChange(o.orderNumber, nextPay)}
          >
            {busyPayment ? (
              <Loader2 size={12} className="rao-spin" />
            ) : (
              payLabel
            )}
          </button>
        </div>
      </td>
    </tr>
  );
}

/* ══ CUSTOM FILTER / SORT DROPDOWN ══ */
function SelectMenu({ icon, value, options, onChange, ariaLabel, minWidth }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const LeadIcon = icon;
  const active = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div className="rao-dd" style={{ minWidth }} ref={ref}>
      <button
        type="button"
        className={`rao-dd-trigger ${open ? "is-open" : ""}`}
        onClick={() => setOpen((p) => !p)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        {LeadIcon && <LeadIcon size={14} className="rao-dd-lead" />}
        <span className="rao-dd-label">{active.label}</span>
        <ChevronDown
          size={15}
          className={`rao-dd-chevron ${open ? "is-rotated" : ""}`}
        />
      </button>

      {open && (
        <div className="rao-dd-menu" role="listbox" aria-label={ariaLabel}>
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={`rao-dd-option ${selected ? "is-selected" : ""}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {selected && <Check size={14} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ══ CUSTOM ORDER STATUS DROPDOWN ══ */
function StatusDropdown({ value, onChange, disabled, compact = false, onOpenChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const active = STATUS_MAP[value] || ORDER_STATUSES[0];

  const updateOpen = (next) => {
    const val = typeof next === "function" ? next(open) : next;
    setOpen(val);
    onOpenChange?.(val);
  };

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        onOpenChange?.(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        onOpenChange?.(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open, onOpenChange]);

  return (
    <div className={`rao-sdd ${compact ? "is-compact" : ""}`} ref={ref}>
      <button
        type="button"
        className={`rao-sdd-trigger ${open ? "is-open" : ""}`}
        disabled={disabled}
        onClick={() => updateOpen((p) => !p)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Update order status"
      >
        <i className={`rao-sdd-dot tone-${active.tone}`} />
        <span className="rao-sdd-label">{active.label}</span>
        {disabled ? (
          <Loader2 size={13} className="rao-spin" />
        ) : (
          <ChevronDown
            size={14}
            className={`rao-dd-chevron ${open ? "is-rotated" : ""}`}
          />
        )}
      </button>

      {open && (
        <div
          className="rao-sdd-menu"
          role="listbox"
          aria-label="Order status options"
        >
          {ORDER_STATUSES.map((opt) => {
            const selected = opt.key === value;
            return (
              <button
                key={opt.key}
                type="button"
                role="option"
                aria-selected={selected}
                className={`rao-sdd-option ${selected ? "is-selected" : ""}`}
                onClick={() => {
                  updateOpen(false);
                  if (opt.key !== value) onChange(opt.key);
                }}
              >
                <span className="rao-sdd-opt-left">
                  <i className={`rao-sdd-dot tone-${opt.tone}`} />
                  <span>{opt.label}</span>
                </span>
                {selected && <Check size={13} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
