import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Loader2,
  Percent,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Ticket,
  Users,
  X,
} from "lucide-react";
import {
  fetchCoupons,
  createCoupon,
  updateCoupon,
  toggleCouponStatus,
} from "../api/admin/adminCouponApi";
import AdminSelect from "../components/AdminSelect";
import { getErrorMessage } from "../utils/getErrorMessage";
import {
  firstError,
  validateCouponCode,
  validateFutureDateTime,
  validateNumber,
  validateText,
} from "../utils/validators";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import "../styles/AdminConsole.css";

const EMPTY_FORM = {
  code: "",
  discountType: "PERCENT",
  discountValue: 10,
  minOrderAmount: 0,
  expiryAt: "",
  maxUsage: 100,
  isActive: true,
  showBanner: false,
  bannerText: "",
  userType: "ALL",
};

const DISCOUNT_TYPE_OPTIONS = [
  { value: "PERCENT", label: "Percentage (%)" },
  { value: "FLAT", label: "Flat Amount (₹)" },
];

const USER_TYPE_OPTIONS = [
  { value: "ALL", label: "All Users" },
  { value: "NEW_USER", label: "New Users" },
  { value: "RETURNING", label: "Returning Users" },
  { value: "PREMIUM", label: "Premium Users" },
];

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [togglingId, setTogglingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    let active = true;
    fetchCoupons()
      .then((res) => {
        if (active) setCoupons(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load coupons");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshCoupons = async () => {
    try {
      setRefreshing(true);
      const res = await fetchCoupons();
      setCoupons(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error("Failed to refresh coupons");
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!showForm) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEsc = (e) => {
      if (e.key === "Escape" && !submitting) setShowForm(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onEsc);
    };
  }, [showForm, submitting]);

  const stats = useMemo(() => {
    const now = Date.now();
    return {
      total: coupons.length,
      active: coupons.filter((c) => c.isActive).length,
      expired: coupons.filter(
        (c) => c.expiryAt && new Date(c.expiryAt).getTime() < now,
      ).length,
      totalUsage: coupons.reduce((sum, c) => sum + (Number(c.usedCount) || 0), 0),
    };
  }, [coupons]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return coupons.filter((c) => {
      const matchSearch =
        !q ||
        (c.code || "").toLowerCase().includes(q) ||
        (c.bannerText || "").toLowerCase().includes(q);
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && c.isActive) ||
        (statusFilter === "INACTIVE" && !c.isActive);
      const matchType = typeFilter === "ALL" || c.discountType === typeFilter;
      return matchSearch && matchStatus && matchType;
    });
  }, [coupons, debouncedSearch, statusFilter, typeFilter]);

  const pagination = usePagination(filtered, 6);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      ...c,
      expiryAt: c.expiryAt ? c.expiryAt.slice(0, 16) : "",
      showBanner: Boolean(c.showBanner),
      bannerText: c.bannerText ?? "",
      userType: c.userType ?? "ALL",
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const isPercent = form.discountType === "PERCENT";
    const nextErrors = {
      code: validateCouponCode(form.code),
      discountValue: validateNumber(form.discountValue, {
        label: isPercent ? "Discount (%)" : "Discount amount",
        required: true,
        positive: true,
        max: isPercent ? 100 : 100000,
      }),
      minOrderAmount: validateNumber(form.minOrderAmount, {
        label: "Minimum order amount",
        required: true,
        min: 0,
      }),
      maxUsage: validateNumber(form.maxUsage, {
        label: "Max usage",
        required: true,
        min: 1,
        integer: true,
      }),
      expiryAt: validateFutureDateTime(form.expiryAt, {
        label: "Expiry date",
        required: true,
        mustBeFuture: !editing,
      }),
      bannerText: form.showBanner
        ? validateText(form.bannerText, { label: "Banner text", required: true, min: 5, max: 180 })
        : "",
    };
    setErrors(nextErrors);
    const first = firstError(nextErrors);
    if (first) {
      toast.error(first);
      return;
    }

    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      discountValue: Number(form.discountValue),
      minOrderAmount: Number(form.minOrderAmount),
      maxUsage: Number(form.maxUsage),
    };
    try {
      setSubmitting(true);
      if (editing) {
        await updateCoupon(editing.id, payload);
        toast.success(`Coupon ${payload.code} updated`);
      } else {
        await createCoupon(payload);
        toast.success(`Coupon ${payload.code} created`);
      }
      setShowForm(false);
      setErrors({});
      await refreshCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save coupon"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (c) => {
    try {
      setTogglingId(c.id);
      await toggleCouponStatus(c.id);
      toast.success(
        `${c.code} ${c.isActive ? "deactivated" : "activated"}`,
      );
      await refreshCoupons();
    } catch {
      toast.error("Action failed");
    } finally {
      setTogglingId(null);
    }
  };

  const copyCode = async (code, id) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      toast.success(`Copied "${code}"`);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      toast.error("Could not copy");
    }
  };

  const hasFilters =
    search.trim().length > 0 || statusFilter !== "ALL" || typeFilter !== "ALL";

  return (
    <div className="radx-page">
      <div className="radx-container">
        {/* HERO */}
        <section className="radx-hero">
          <div className="radx-hero-left">
            <span className="radx-eyebrow">
              <Sparkles size={11} /> Offers &amp; Campaigns
            </span>
            <h1 className="radx-title">
              Coupon <em>Management</em>
            </h1>
            <p className="radx-sub">
              Create flat or percentage promo codes, target customer segments,
              and control storefront banners.
            </p>
          </div>
          <div className="radx-hero-actions">
            <button
              type="button"
              className="radx-btn-ghost"
              onClick={refreshCoupons}
              disabled={refreshing || loading}
            >
              <RefreshCw size={15} className={refreshing ? "radx-spin" : ""} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              className="radx-btn-gold"
              onClick={openCreate}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Create Coupon</span>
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
              <Tag size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Total Coupons</span>
              <strong className="radx-stat-value">{stats.total}</strong>
              <span className="radx-stat-hint">All promo codes</span>
            </span>
          </button>

          <button
            type="button"
            className={`radx-stat ${statusFilter === "ACTIVE" ? "is-selected" : ""}`}
            onClick={() => setStatusFilter("ACTIVE")}
          >
            <span className="radx-stat-icon tone-green">
              <CheckCircle2 size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Active</span>
              <strong className="radx-stat-value">{stats.active}</strong>
              <span className="radx-stat-hint">Live for checkout</span>
            </span>
          </button>

          <div className="radx-stat is-static">
            <span className="radx-stat-icon tone-rose">
              <Clock size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Expired</span>
              <strong className="radx-stat-value">{stats.expired}</strong>
              <span className="radx-stat-hint">Past expiry date</span>
            </span>
          </div>

          <div className="radx-stat is-static">
            <span className="radx-stat-icon tone-gold">
              <Users size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Total Redemptions</span>
              <strong className="radx-stat-value">{stats.totalUsage}</strong>
              <span className="radx-stat-hint">Used by customers</span>
            </span>
          </div>
        </section>

        {/* TOOLBAR */}
        <section className="radx-toolbar">
          <div className="radx-search">
            <Search size={16} className="radx-search-icon" />
            <input
              type="text"
              placeholder="Search coupon code or banner text…"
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
                { key: "ALL", label: "All" },
                { key: "ACTIVE", label: "Active" },
                { key: "INACTIVE", label: "Inactive" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className={`radx-pill ${statusFilter === t.key ? "is-active" : ""}`}
                  onClick={() => setStatusFilter(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="radx-pills">
              {[
                { key: "ALL", label: "All Types" },
                { key: "PERCENT", label: "% Off" },
                { key: "FLAT", label: "Flat ₹" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className={`radx-pill ${typeFilter === t.key ? "is-active" : ""}`}
                  onClick={() => setTypeFilter(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {!loading && (
          <div className="radx-meta-bar">
            <span>
              Showing <strong>{filtered.length}</strong> of{" "}
              <strong>{stats.total}</strong> coupons
            </span>
            {hasFilters && (
              <button
                type="button"
                className="radx-reset-link"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                  setTypeFilter("ALL");
                }}
              >
                <RotateCcw size={12} /> Reset filters
              </button>
            )}
          </div>
        )}

        {/* CONTENT */}
        {loading ? (
          <PageLoader message="Loading coupons…" />
        ) : filtered.length === 0 ? (
          <div className="radx-empty">
            <span className="radx-empty-icon">
              <Ticket size={26} />
            </span>
            <h3>No coupons found</h3>
            <p>
              {hasFilters
                ? "Try clearing your filters."
                : "Create your first promo code to reward shoppers."}
            </p>
            {!hasFilters && (
              <button
                type="button"
                className="radx-btn-primary"
                onClick={openCreate}
              >
                <Plus size={15} /> Create First Coupon
              </button>
            )}
          </div>
        ) : (
          <div className="radx-grid">
            {pagination.paginatedItems.map((c) => {
              const isExpired =
                c.expiryAt && new Date(c.expiryAt).getTime() < Date.now();
              const isPct = c.discountType === "PERCENT";
              const pct =
                c.maxUsage > 0 ? ((c.usedCount || 0) / c.maxUsage) * 100 : 0;
              const barColor =
                pct >= 100 ? "#be123c" : pct >= 75 ? "#d97706" : "#15803d";

              return (
                <article key={c.id} className="radx-card">
                  <div className="radx-card-head">
                    <button
                      type="button"
                      className="radx-coupon-code"
                      onClick={() => copyCode(c.code, c.id)}
                      title="Copy code"
                    >
                      <Ticket size={13} />
                      <span>{c.code}</span>
                      {copiedId === c.id ? <Check size={12} /> : <Copy size={11} />}
                    </button>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      {isExpired && (
                        <span className="radx-badge tone-rose">Expired</span>
                      )}
                      <span
                        className={`radx-badge tone-${
                          c.isActive ? "green" : "slate"
                        }`}
                      >
                        {c.isActive ? "Active" : "Paused"}
                      </span>
                    </div>
                  </div>

                  <div className="radx-card-body">
                    <div className="radx-amount-box">
                      <small>{isPct ? "Percentage Off" : "Flat Discount"}</small>
                      <strong>
                        {isPct ? `${c.discountValue}%` : `₹${c.discountValue}`}
                      </strong>
                    </div>

                    <div className="radx-kv">
                      <span>Min Order</span>
                      <strong>₹{Number(c.minOrderAmount || 0).toLocaleString("en-IN")}</strong>
                    </div>
                    <div className="radx-kv">
                      <span>Audience</span>
                      <span className="radx-badge tone-gold">
                        {(c.userType || "ALL").replace("_", " ")}
                      </span>
                    </div>
                    <div className="radx-kv">
                      <span>Expires</span>
                      <strong>
                        {c.expiryAt
                          ? new Date(c.expiryAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "No expiry"}
                      </strong>
                    </div>

                    <div>
                      <div className="radx-kv" style={{ marginBottom: 5 }}>
                        <span>Usage</span>
                        <strong>
                          {c.usedCount || 0} / {c.maxUsage}
                        </strong>
                      </div>
                      <div className="radx-progress">
                        <i
                          style={{
                            width: `${Math.min(pct, 100)}%`,
                            background: barColor,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="radx-card-foot">
                    <button
                      type="button"
                      className="radx-action-btn is-edit"
                      onClick={() => openEdit(c)}
                    >
                      <Edit3 size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className={`radx-switch ${c.isActive ? "on" : "off"}`}
                      disabled={togglingId === c.id}
                      onClick={() => handleToggle(c)}
                      title={c.isActive ? "Pause coupon" : "Activate coupon"}
                      aria-label={`Toggle ${c.code}`}
                    >
                      <span className="radx-switch-thumb" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
          label="coupons"
        />
      </div>

      {/* MODAL */}
      {showForm && (
        <div
          className="radx-backdrop"
          onClick={() => !submitting && setShowForm(false)}
        >
          <div
            className="radx-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="radx-modal-head">
              <h2>{editing ? "Edit Coupon" : "Create New Coupon"}</h2>
              <button
                type="button"
                className="radx-modal-close"
                onClick={() => !submitting && setShowForm(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form className="radx-modal-body" onSubmit={handleSubmit} noValidate>
              <div className="radx-field">
                <label className="radx-label">Coupon Code *</label>
                <input
                  type="text"
                  className={`radx-input ${errors.code ? "rb-input-invalid" : ""}`}
                  style={{
                    fontFamily: "ui-monospace, monospace",
                    fontWeight: 800,
                    letterSpacing: "0.08em",
                  }}
                  placeholder="e.g. RAJBHOG50"
                  value={form.code}
                  onChange={(e) => {
                    setForm({ ...form, code: e.target.value.toUpperCase() });
                    if (errors.code) setErrors((p) => ({ ...p, code: "" }));
                  }}
                  autoFocus
                />
                {errors.code && <span className="rb-field-error">{errors.code}</span>}
              </div>

              <div className="radx-row-2">
                <div className="radx-field">
                  <span className="radx-label">Discount Type</span>
                  <AdminSelect
                    icon={Percent}
                    value={form.discountType}
                    options={DISCOUNT_TYPE_OPTIONS}
                    fullWidth
                    ariaLabel="Discount type"
                    onChange={(val) => {
                      setForm({ ...form, discountType: val });
                      if (errors.discountValue) setErrors((p) => ({ ...p, discountValue: "" }));
                    }}
                  />
                </div>
                <div className="radx-field">
                  <label className="radx-label">
                    Discount Value {form.discountType === "PERCENT" ? "(%)" : "(₹)"} *
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    className={`radx-input ${errors.discountValue ? "rb-input-invalid" : ""}`}
                    value={form.discountValue}
                    onChange={(e) => {
                      setForm({ ...form, discountValue: e.target.value });
                      if (errors.discountValue) setErrors((p) => ({ ...p, discountValue: "" }));
                    }}
                  />
                  {errors.discountValue && <span className="rb-field-error">{errors.discountValue}</span>}
                </div>
              </div>

              <div className="radx-row-2">
                <div className="radx-field">
                  <label className="radx-label">Min Order Amount (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    className={`radx-input ${errors.minOrderAmount ? "rb-input-invalid" : ""}`}
                    value={form.minOrderAmount}
                    onChange={(e) => {
                      setForm({ ...form, minOrderAmount: e.target.value });
                      if (errors.minOrderAmount) setErrors((p) => ({ ...p, minOrderAmount: "" }));
                    }}
                  />
                  {errors.minOrderAmount && <span className="rb-field-error">{errors.minOrderAmount}</span>}
                </div>
                <div className="radx-field">
                  <label className="radx-label">Max Usage *</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className={`radx-input ${errors.maxUsage ? "rb-input-invalid" : ""}`}
                    value={form.maxUsage}
                    onChange={(e) => {
                      setForm({ ...form, maxUsage: e.target.value });
                      if (errors.maxUsage) setErrors((p) => ({ ...p, maxUsage: "" }));
                    }}
                  />
                  {errors.maxUsage && <span className="rb-field-error">{errors.maxUsage}</span>}
                </div>
              </div>

              <div className="radx-row-2">
                <div className="radx-field">
                  <label className="radx-label">Expiry Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    className={`radx-input ${errors.expiryAt ? "rb-input-invalid" : ""}`}
                    value={form.expiryAt}
                    onChange={(e) => {
                      setForm({ ...form, expiryAt: e.target.value });
                      if (errors.expiryAt) setErrors((p) => ({ ...p, expiryAt: "" }));
                    }}
                  />
                  {errors.expiryAt && <span className="rb-field-error">{errors.expiryAt}</span>}
                </div>
                <div className="radx-field">
                  <span className="radx-label">Target Audience</span>
                  <AdminSelect
                    icon={Users}
                    value={form.userType}
                    options={USER_TYPE_OPTIONS}
                    fullWidth
                    ariaLabel="Target user type"
                    onChange={(val) => setForm({ ...form, userType: val })}
                  />
                </div>
              </div>

              <div className="radx-setting-row">
                <div>
                  <strong>Show Promo Banner</strong>
                  <small>Highlight this coupon on the storefront banner</small>
                </div>
                <button
                  type="button"
                  className={`radx-switch ${form.showBanner ? "on" : "off"}`}
                  onClick={() => {
                    setForm({ ...form, showBanner: !form.showBanner });
                    if (errors.bannerText) setErrors((p) => ({ ...p, bannerText: "" }));
                  }}
                >
                  <span className="radx-switch-thumb" />
                </button>
              </div>

              {form.showBanner && (
                <div className="radx-field">
                  <label className="radx-label">Banner Text *</label>
                  <input
                    type="text"
                    className={`radx-input ${errors.bannerText ? "rb-input-invalid" : ""}`}
                    placeholder="e.g. Get ₹100 OFF on orders above ₹500"
                    value={form.bannerText}
                    onChange={(e) => {
                      setForm({ ...form, bannerText: e.target.value });
                      if (errors.bannerText) setErrors((p) => ({ ...p, bannerText: "" }));
                    }}
                  />
                  {errors.bannerText && <span className="rb-field-error">{errors.bannerText}</span>}
                </div>
              )}

              <div className="radx-modal-foot" style={{ padding: "12px 0 0", background: "none", borderTop: "none" }}>
                <button
                  type="button"
                  className="radx-btn-outline"
                  onClick={() => setShowForm(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="radx-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={14} className="radx-spin" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      {editing ? "Update Coupon" : "Create Coupon"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
