import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Hash,
  IndianRupee,
  LayoutGrid,
  List,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import {
  fetchAllPayments,
  updatePaymentStatus,
} from "../api/admin/adminPaymentApi";
import AdminSelect from "../components/AdminSelect";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import { getErrorMessage } from "../utils/getErrorMessage";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/AdminConsole.css";

const PAY_STATUS_OPTIONS = [
  { value: "PAID", label: "Paid", dot: "green" },
  { value: "PENDING", label: "Pending", dot: "amber" },
  { value: "REFUNDED", label: "Refunded", dot: "rose" },
];

const METHOD_OPTIONS = [
  { value: "ALL", label: "All Methods" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
  { value: "COD", label: "Cash on Delivery" },
  { value: "NET_BANKING", label: "Net Banking" },
];

const STATUS_BADGE = {
  PAID: { tone: "green", label: "Paid", icon: CheckCircle2 },
  PENDING: { tone: "amber", label: "Pending", icon: Clock },
  REFUNDED: { tone: "rose", label: "Refunded", icon: XCircle },
};

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("grid");
  const [busyOrder, setBusyOrder] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    let active = true;
    fetchAllPayments()
      .then((res) => {
        if (active) setPayments(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load payments");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshPayments = async () => {
    try {
      setRefreshing(true);
      const res = await fetchAllPayments();
      setPayments(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error("Failed to refresh payments");
    } finally {
      setRefreshing(false);
    }
  };

  useLiveUpdates(
    ["PAYMENT_UPDATED", "ORDER_PLACED", "ORDER_STATUS", "QC_PASSED"],
    () => {
      fetchAllPayments()
        .then((res) => setPayments(Array.isArray(res.data) ? res.data : []))
        .catch(() => {});
    },
  );

  const stats = useMemo(() => {
    const paidList = payments.filter((p) => p.paymentStatus === "PAID");
    const collected = paidList.reduce((s, p) => s + Number(p.amount || 0), 0);
    return {
      total: payments.length,
      paid: paidList.length,
      pending: payments.filter((p) => p.paymentStatus === "PENDING").length,
      refunded: payments.filter((p) => p.paymentStatus === "REFUNDED").length,
      collected,
    };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return payments.filter((p) => {
      const matchSearch =
        !q ||
        (p.orderNumber || "").toLowerCase().includes(q) ||
        (p.transactionId || "").toLowerCase().includes(q) ||
        (p.customerName || "").toLowerCase().includes(q) ||
        (p.customerEmail || "").toLowerCase().includes(q) ||
        (p.customerPhone || "").toLowerCase().includes(q);
      const matchStatus =
        statusFilter === "ALL" || p.paymentStatus === statusFilter;
      const matchMethod =
        methodFilter === "ALL" || p.paymentMethod === methodFilter;
      return matchSearch && matchStatus && matchMethod;
    });
  }, [payments, debouncedSearch, statusFilter, methodFilter]);

  const pagination = usePagination(filtered, 6);

  const changeStatus = async (orderNumber, status) => {
    const prevPayments = payments;
    setPayments((prev) =>
      prev.map((p) =>
        p.orderNumber === orderNumber ? { ...p, paymentStatus: status } : p,
      ),
    );
    toast.success(
      status === "REFUNDED"
        ? `Order #${orderNumber} refunded to customer wallet`
        : `Payment #${orderNumber} marked as ${status}`,
    );
    try {
      setBusyOrder(orderNumber);
      await updatePaymentStatus(orderNumber, status);
      fetchAllPayments()
        .then((res) => {
          if (Array.isArray(res.data)) setPayments(res.data);
        })
        .catch(() => {});
    } catch (e) {
      setPayments(prevPayments);
      toast.error(getErrorMessage(e, "Unable to update payment status"));
    } finally {
      setBusyOrder(null);
    }
  };

  const copyText = async (val, key) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(key);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1600);
    } catch {
      toast.error("Could not copy");
    }
  };

  const hasFilters =
    search.trim().length > 0 || statusFilter !== "ALL" || methodFilter !== "ALL";

  return (
    <div className="radx-page">
      <div className="radx-container">
        {/* HERO */}
        <section className="radx-hero">
          <div className="radx-hero-left">
            <span className="radx-eyebrow">
              <Sparkles size={11} /> Treasury &amp; Ledger
            </span>
            <h1 className="radx-title">
              Payment <em>Management</em>
            </h1>
            <p className="radx-sub">
              Monitor UPI, Card, COD, and Net Banking transactions, verify
              settlements, and reconcile refunds cleanly.
            </p>
          </div>

          <div className="radx-hero-actions">
            <button
              type="button"
              className="radx-btn-ghost"
              onClick={refreshPayments}
              disabled={refreshing || loading}
            >
              <RefreshCw size={15} className={refreshing ? "radx-spin" : ""} />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
          </div>
        </section>

        {/* STATS */}
        <section className="radx-stats">
          <button
            type="button"
            className={`radx-stat ${statusFilter === "ALL" ? "is-selected" : ""}`}
            onClick={() => setStatusFilter("ALL")}
          >
            <span className="radx-stat-icon tone-maroon">
              <CreditCard size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Transactions</span>
              <strong className="radx-stat-value">{stats.total}</strong>
              <span className="radx-stat-hint">All payment records</span>
            </span>
          </button>

          <button
            type="button"
            className={`radx-stat ${statusFilter === "PAID" ? "is-selected" : ""}`}
            onClick={() => setStatusFilter("PAID")}
          >
            <span className="radx-stat-icon tone-green">
              <IndianRupee size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Collected ({stats.paid})</span>
              <strong className="radx-stat-value">
                ₹{stats.collected.toLocaleString("en-IN")}
              </strong>
              <span className="radx-stat-hint">Verified paid orders</span>
            </span>
          </button>

          <button
            type="button"
            className={`radx-stat ${statusFilter === "PENDING" ? "is-selected" : ""}`}
            onClick={() => setStatusFilter("PENDING")}
          >
            <span className="radx-stat-icon tone-amber">
              <Clock size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Pending</span>
              <strong className="radx-stat-value">{stats.pending}</strong>
              <span className="radx-stat-hint">Awaiting settlement</span>
            </span>
          </button>

          <button
            type="button"
            className={`radx-stat ${statusFilter === "REFUNDED" ? "is-selected" : ""}`}
            onClick={() => setStatusFilter("REFUNDED")}
          >
            <span className="radx-stat-icon tone-rose">
              <XCircle size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Refunded</span>
              <strong className="radx-stat-value">{stats.refunded}</strong>
              <span className="radx-stat-hint">Returned to customers</span>
            </span>
          </button>
        </section>

        {/* TOOLBAR */}
        <section className="radx-toolbar">
          <div className="radx-search">
            <Search size={16} className="radx-search-icon" />
            <input
              type="text"
              placeholder="Search order number or transaction ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="radx-search-clear"
                onClick={() => setSearch("")}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="radx-toolbar-right">
            <div className="radx-pills">
              {[
                { key: "ALL", label: "All", count: stats.total },
                { key: "PAID", label: "Paid", count: stats.paid },
                { key: "PENDING", label: "Pending", count: stats.pending },
                { key: "REFUNDED", label: "Refunded", count: stats.refunded },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className={`radx-pill ${statusFilter === t.key ? "is-active" : ""}`}
                  onClick={() => setStatusFilter(t.key)}
                >
                  <span>{t.label}</span>
                  <span className="radx-pill-count">{t.count}</span>
                </button>
              ))}
            </div>

            <AdminSelect
              icon={CreditCard}
              value={methodFilter}
              options={METHOD_OPTIONS}
              onChange={setMethodFilter}
              ariaLabel="Filter payment method"
              minWidth={168}
              align="right"
            />

            <div className="radx-view-toggle">
              <button
                type="button"
                className={`radx-view-btn ${viewMode === "grid" ? "is-active" : ""}`}
                onClick={() => setViewMode("grid")}
                title="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`radx-view-btn ${viewMode === "list" ? "is-active" : ""}`}
                onClick={() => setViewMode("list")}
                title="Table view"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </section>

        {!loading && (
          <div className="radx-meta-bar">
            <span>
              Showing <strong>{filtered.length}</strong> of{" "}
              <strong>{stats.total}</strong> payments
            </span>
            {hasFilters && (
              <button
                type="button"
                className="radx-reset-link"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                  setMethodFilter("ALL");
                }}
              >
                <RotateCcw size={12} /> Reset filters
              </button>
            )}
          </div>
        )}

        {/* CONTENT */}
        {loading ? (
          <PageLoader message="Loading payments…" />
        ) : filtered.length === 0 ? (
          <div className="radx-empty">
            <span className="radx-empty-icon">
              <CreditCard size={26} />
            </span>
            <h3>No payments found</h3>
            <p>
              {hasFilters
                ? "Try clearing your search or status filter."
                : "Customer payment records will appear here."}
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <>
            <div className="radx-grid">
              {pagination.paginatedItems.map((p) => (
                <PaymentCard
                  key={p.orderNumber}
                  payment={p}
                  busy={busyOrder === p.orderNumber}
                  copied={copiedId === p.orderNumber}
                  onCopy={() => copyText(p.orderNumber, p.orderNumber)}
                  onStatusChange={changeStatus}
                />
              ))}
            </div>
            <Pagination
              page={pagination.page}
              pageSize={pagination.pageSize}
              totalItems={pagination.totalItems}
              totalPages={pagination.totalPages}
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
              label="payments"
            />
          </>
        ) : (
          <>
            <div className="radx-table-wrap">
              <div className="radx-table-scroll">
                <table className="radx-table">
                  <thead>
                    <tr>
                      <th>Order No.</th>
                      <th>Customer</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Transaction ID</th>
                      <th>Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagination.paginatedItems.map((p) => (
                      <PaymentRow
                        key={p.orderNumber}
                        payment={p}
                        busy={busyOrder === p.orderNumber}
                        copied={copiedId === p.orderNumber}
                        onCopy={() => copyText(p.orderNumber, p.orderNumber)}
                        onStatusChange={changeStatus}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="radx-mobile-cards">
                {pagination.paginatedItems.map((p) => (
                  <PaymentCard
                    key={p.orderNumber}
                    payment={p}
                    busy={busyOrder === p.orderNumber}
                    copied={copiedId === p.orderNumber}
                    onCopy={() => copyText(p.orderNumber, p.orderNumber)}
                    onStatusChange={changeStatus}
                  />
                ))}
              </div>
            </div>
            <Pagination
              page={pagination.page}
              pageSize={pagination.pageSize}
              totalItems={pagination.totalItems}
              totalPages={pagination.totalPages}
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
              label="payments"
            />
          </>
        )}
      </div>
    </div>
  );
}

function PaymentCard({ payment: p, busy, copied, onCopy, onStatusChange }) {
  const [openMenu, setOpenMenu] = useState(false);
  const cfg = STATUS_BADGE[p.paymentStatus] || STATUS_BADGE.PENDING;
  const BadgeIcon = cfg.icon;
  const isLocked =
    p.paymentStatus === "REFUNDED" ||
    (p.orderStatus === "CANCELLED" && p.paymentStatus === "PENDING");

  return (
    <article className={`radx-card ${openMenu ? "is-dropdown-open" : ""}`}>
      <div className="radx-card-head">
        <button type="button" className="radx-mono-btn" onClick={onCopy}>
          <Hash size={12} />
          <span>{p.orderNumber}</span>
          {copied ? <Check size={12} /> : <Copy size={11} />}
        </button>
        <span className={`radx-badge tone-${cfg.tone}`}>
          <BadgeIcon size={12} />
          {cfg.label}
        </span>
      </div>

      <div className="radx-card-body">
        <div className="radx-amount-box">
          <small>Amount</small>
          <strong>₹{Number(p.amount || 0).toLocaleString("en-IN")}</strong>
        </div>

        <div className="radx-kv">
          <span>Customer</span>
          <strong>{p.customerName || "Customer"}</strong>
        </div>
        {p.customerEmail && (
          <div className="radx-kv">
            <span>Email</span>
            <strong style={{ wordBreak: "break-word", textAlign: "right" }}>
              {p.customerEmail}
            </strong>
          </div>
        )}
        {p.customerPhone && (
          <div className="radx-kv">
            <span>Phone</span>
            <strong>{p.customerPhone}</strong>
          </div>
        )}
        {p.orderStatus && (
          <div className="radx-kv">
            <span>Order Status</span>
            <span className="radx-badge tone-slate">
              {String(p.orderStatus).replace(/_/g, " ")}
            </span>
          </div>
        )}
        <div className="radx-kv">
          <span>Method</span>
          <span className="radx-badge tone-gold">{p.paymentMethod || "—"}</span>
        </div>
        {p.paymentStatus === "REFUNDED" && Number(p.refundAmount) > 0 && (
          <div className="radx-kv">
            <span>Refunded</span>
            <strong style={{ color: "#15803d" }}>
              ₹{Number(p.refundAmount).toLocaleString("en-IN")}
            </strong>
          </div>
        )}
        <div className="radx-kv">
          <span>Transaction ID</span>
          <strong>{p.transactionId || "—"}</strong>
        </div>
        <div className="radx-kv">
          <span>Recorded</span>
          <strong>
            {p.createdAt
              ? new Date(p.createdAt).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "—"}
          </strong>
        </div>
      </div>

      <div className="radx-card-foot">
        <AdminSelect
          value={p.paymentStatus}
          options={PAY_STATUS_OPTIONS}
          disabled={isLocked}
          loading={busy}
          fullWidth
          ariaLabel={`Update payment status for ${p.orderNumber}`}
          onOpenChange={setOpenMenu}
          onChange={(next) => onStatusChange(p.orderNumber, next)}
        />
      </div>
    </article>
  );
}

function PaymentRow({ payment: p, busy, copied, onCopy, onStatusChange }) {
  const [openMenu, setOpenMenu] = useState(false);
  const cfg = STATUS_BADGE[p.paymentStatus] || STATUS_BADGE.PENDING;
  const BadgeIcon = cfg.icon;
  const isLocked =
    p.paymentStatus === "REFUNDED" ||
    (p.orderStatus === "CANCELLED" && p.paymentStatus === "PENDING");

  return (
    <tr className={openMenu ? "is-dropdown-open" : ""}>
      <td>
        <button type="button" className="radx-mono-btn" onClick={onCopy}>
          <Hash size={12} />
          <span>{p.orderNumber}</span>
          {copied ? <Check size={12} /> : <Copy size={11} />}
        </button>
      </td>
      <td>
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <strong style={{ fontSize: "0.84rem" }}>
            {p.customerName || "Customer"}
          </strong>
          {p.customerPhone && (
            <small style={{ color: "#766267" }}>{p.customerPhone}</small>
          )}
          <small style={{ color: "#766267" }}>{p.customerEmail || "—"}</small>
        </div>
      </td>
      <td>
        <strong>₹{Number(p.amount || 0).toLocaleString("en-IN")}</strong>
      </td>
      <td>
        <span className="radx-badge tone-gold">{p.paymentMethod || "—"}</span>
      </td>
      <td>
        <span className={`radx-badge tone-${cfg.tone}`}>
          <BadgeIcon size={12} />
          {cfg.label}
        </span>
      </td>
      <td>{p.transactionId || "—"}</td>
      <td>
        <AdminSelect
          value={p.paymentStatus}
          options={PAY_STATUS_OPTIONS}
          disabled={isLocked}
          loading={busy}
          compact
          minWidth={132}
          align="right"
          ariaLabel={`Update payment status for ${p.orderNumber}`}
          onOpenChange={setOpenMenu}
          onChange={(next) => onStatusChange(p.orderNumber, next)}
        />
      </td>
    </tr>
  );
}
