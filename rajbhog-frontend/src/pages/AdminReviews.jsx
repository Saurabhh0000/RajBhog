import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Calendar,
  CheckCircle2,
  Clock,
  LayoutGrid,
  List,
  Loader2,
  MessageSquare,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Store,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  fetchAllReviews,
  updateReviewStatus,
} from "../api/admin/adminReviewApi";
import {
  deleteAdminStoreReview,
  fetchAdminStoreReviews,
  updateAdminStoreReviewStatus,
} from "../api/storeReviewApi";
import AdminSelect from "../components/AdminSelect";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/AdminConsole.css";

const RATING_OPTIONS = [
  { value: "ALL", label: "All Ratings" },
  { value: "5", label: "5 Stars" },
  { value: "4", label: "4 Stars" },
  { value: "3", label: "3 Stars" },
  { value: "2", label: "2 Stars" },
  { value: "1", label: "1 Star" },
];

function Stars({ rating, size = 14 }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          fill={i <= rating ? "#d97706" : "none"}
          stroke={i <= rating ? "#d97706" : "#cbb9aa"}
        />
      ))}
    </span>
  );
}

export default function AdminReviews({ scope = "PRODUCT" }) {
  const reviewScope = scope;
  const [reviews, setReviews] = useState([]);
  const [brandReviews, setBrandReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("grid");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAllReviews(),
      fetchAdminStoreReviews().catch(() => ({ data: [] })),
    ])
      .then(([prodRes, brandRes]) => {
        if (!active) return;
        setReviews(Array.isArray(prodRes.data) ? prodRes.data : []);
        setBrandReviews(Array.isArray(brandRes.data) ? brandRes.data : []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load reviews");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshReviews = async () => {
    try {
      setRefreshing(true);
      const [prodRes, brandRes] = await Promise.all([
        fetchAllReviews(),
        fetchAdminStoreReviews().catch(() => ({ data: [] })),
      ]);
      setReviews(Array.isArray(prodRes.data) ? prodRes.data : []);
      setBrandReviews(Array.isArray(brandRes.data) ? brandRes.data : []);
    } catch {
      toast.error("Failed to refresh reviews");
    } finally {
      setRefreshing(false);
    }
  };

  useLiveUpdates(["REVIEW_SUBMITTED", "STORE_REVIEW_UPDATED"], () => {
    Promise.all([
      fetchAllReviews(),
      fetchAdminStoreReviews().catch(() => ({ data: [] })),
    ])
      .then(([prodRes, brandRes]) => {
        setReviews(Array.isArray(prodRes.data) ? prodRes.data : []);
        setBrandReviews(Array.isArray(brandRes.data) ? brandRes.data : []);
      })
      .catch(() => {});
  });

  const activeList = reviewScope === "BRAND" ? brandReviews : reviews;

  const stats = useMemo(() => {
    const total = activeList.length;
    const approved = activeList.filter((r) => r.approved).length;
    const pending = total - approved;
    const avg = total
      ? (
          activeList.reduce((sum, r) => sum + Number(r.rating || 0), 0) / total
        ).toFixed(1)
      : "0.0";
    return { total, approved, pending, avg };
  }, [activeList]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return activeList.filter((r) => {
      const matchSearch =
        !q ||
        (r.productName || "").toLowerCase().includes(q) ||
        (r.userName || "").toLowerCase().includes(q) ||
        (r.userEmail || "").toLowerCase().includes(q) ||
        (r.comment || "").toLowerCase().includes(q);
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "APPROVED" && r.approved) ||
        (statusFilter === "PENDING" && !r.approved);
      const matchRating =
        ratingFilter === "ALL" || Number(r.rating) === Number(ratingFilter);
      return matchSearch && matchStatus && matchRating;
    });
  }, [activeList, debouncedSearch, statusFilter, ratingFilter]);

  const pagination = usePagination(filtered, 6);

  const changeStatus = async (id, approved) => {
    const prevReviews = reviews;
    const prevBrandReviews = brandReviews;
    if (reviewScope === "BRAND") {
      setBrandReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, approved } : r)),
      );
      toast.success(
        approved ? "RAJBHOG review visible on Home" : "RAJBHOG review hidden",
      );
    } else {
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, approved } : r)),
      );
      toast.success(approved ? "Review approved" : "Review hidden");
    }

    try {
      setBusyId(id);
      if (reviewScope === "BRAND") {
        await updateAdminStoreReviewStatus(id, approved);
      } else {
        await updateReviewStatus(id, approved);
      }
      refreshReviews();
    } catch (err) {
      setReviews(prevReviews);
      setBrandReviews(prevBrandReviews);
      toast.error(getErrorMessage(err, "Failed to update review"));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBrandReview = async (id) => {
    const prevBrandReviews = brandReviews;
    setBrandReviews((prev) => prev.filter((r) => r.id !== id));
    toast.success("RAJBHOG review deleted");
    try {
      setBusyId(id);
      await deleteAdminStoreReview(id);
      refreshReviews();
    } catch (err) {
      setBrandReviews(prevBrandReviews);
      toast.error(getErrorMessage(err, "Failed to delete review"));
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== "ALL" ||
    ratingFilter !== "ALL";

  return (
    <div className="radx-page">
      <div className="radx-container">
        {/* HERO */}
        <section className="radx-hero">
          <div className="radx-hero-left">
            <span className="radx-eyebrow">
              <Sparkles size={11} /> Customer Feedback
            </span>
            <h1 className="radx-title">
              {reviewScope === "BRAND" ? (
                <>
                  RAJBHOG <em>Review &amp; Rating</em>
                </>
              ) : (
                <>
                  Product <em>Review &amp; Rating</em>
                </>
              )}
            </h1>
            <p className="radx-sub">
              {reviewScope === "BRAND"
                ? "Moderate customer brand ratings and reviews before they appear on the RAJBHOG home page."
                : "Moderate customer ratings and reviews before they appear on RAJBHOG product pages."}
            </p>
          </div>
          <div className="radx-hero-actions">
            <button
              type="button"
              className="radx-btn-ghost"
              onClick={refreshReviews}
              disabled={refreshing || loading}
            >
              <RefreshCw size={15} className={refreshing ? "radx-spin" : ""} />
              <span>Refresh</span>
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
              <MessageSquare size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Total Reviews</span>
              <strong className="radx-stat-value">{stats.total}</strong>
              <span className="radx-stat-hint">All feedback received</span>
            </span>
          </button>

          <button
            type="button"
            className={`radx-stat ${statusFilter === "APPROVED" ? "is-selected" : ""}`}
            onClick={() => setStatusFilter("APPROVED")}
          >
            <span className="radx-stat-icon tone-green">
              <CheckCircle2 size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Approved</span>
              <strong className="radx-stat-value">{stats.approved}</strong>
              <span className="radx-stat-hint">Published on storefront</span>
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
              <span className="radx-stat-hint">Awaiting moderation</span>
            </span>
          </button>

          <div className="radx-stat is-static">
            <span className="radx-stat-icon tone-gold">
              <Star size={19} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Average Rating</span>
              <strong className="radx-stat-value">{stats.avg} ★</strong>
              <span className="radx-stat-hint">Across all reviews</span>
            </span>
          </div>
        </section>

        {/* TOOLBAR */}
        <section className="radx-toolbar">
          <div className="radx-search">
            <Search size={16} className="radx-search-icon" />
            <input
              type="text"
              placeholder={
                reviewScope === "BRAND"
                  ? "Search customer name, email, or review…"
                  : "Search product name or comment…"
              }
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
                { key: "APPROVED", label: "Approved", count: stats.approved },
                { key: "PENDING", label: "Pending", count: stats.pending },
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
              icon={Star}
              value={ratingFilter}
              options={RATING_OPTIONS}
              onChange={setRatingFilter}
              ariaLabel="Filter by star rating"
              minWidth={148}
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
              <strong>{stats.total}</strong> reviews
            </span>
            {hasFilters && (
              <button
                type="button"
                className="radx-reset-link"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                  setRatingFilter("ALL");
                }}
              >
                <RotateCcw size={12} /> Reset filters
              </button>
            )}
          </div>
        )}

        {/* CONTENT */}
        {loading ? (
          <PageLoader message="Loading reviews…" />
        ) : filtered.length === 0 ? (
          <div className="radx-empty">
            <span className="radx-empty-icon">
              <MessageSquare size={26} />
            </span>
            <h3>No reviews found</h3>
            <p>
              {hasFilters
                ? "Try adjusting your filters or search query."
                : "Customer reviews will appear here once submitted."}
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="radx-grid">
            {pagination.paginatedItems.map((r) => (
              <article key={r.id} className="radx-card">
                <div className="radx-card-head">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 9,
                      minWidth: 0,
                    }}
                  >
                    <span className="radx-stat-icon tone-maroon" style={{ width: 34, height: 34, borderRadius: 10 }}>
                      {reviewScope === "BRAND" ? <Store size={15} /> : <Package size={15} />}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 800,
                          fontSize: "0.88rem",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {reviewScope === "BRAND"
                          ? r.userName || "RAJBHOG Customer"
                          : r.productName}
                      </div>
                      {(reviewScope === "BRAND" ? r.userEmail : r.unit) && (
                        <small style={{ color: "#766267", fontSize: 11 }}>
                          {reviewScope === "BRAND" ? r.userEmail : r.unit}
                        </small>
                      )}
                    </div>
                  </div>
                  <span
                    className={`radx-badge tone-${
                      r.approved ? "green" : "amber"
                    }`}
                  >
                    {r.approved
                      ? reviewScope === "BRAND"
                        ? "Visible"
                        : "Approved"
                      : reviewScope === "BRAND"
                        ? "Hidden"
                        : "Pending"}
                  </span>
                </div>

                <div className="radx-card-body">
                  <div className="radx-kv">
                    <Stars rating={r.rating} size={15} />
                    <strong>{Number(r.rating || 0).toFixed(1)} / 5</strong>
                  </div>

                  <p
                    style={{
                      fontSize: "0.84rem",
                      lineHeight: 1.55,
                      color: r.comment ? "#4a3a3f" : "#9b898e",
                      fontStyle: r.comment ? "normal" : "italic",
                    }}
                  >
                    {r.comment ? `“${r.comment}”` : "No written comment provided."}
                  </p>

                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      fontSize: 11.5,
                      color: "#766267",
                      marginTop: "auto",
                    }}
                  >
                    <Calendar size={12} />
                    {r.createdAt
                      ? new Date(r.createdAt).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </div>
                </div>

                <div className="radx-card-foot" style={{ gap: 8 }}>
                  {!r.approved ? (
                    <button
                      type="button"
                      className="radx-action-btn is-approve"
                      style={{ flex: 1 }}
                      disabled={busyId === r.id}
                      onClick={() => changeStatus(r.id, true)}
                    >
                      {busyId === r.id ? (
                        <Loader2 size={13} className="radx-spin" />
                      ) : (
                        <CheckCircle2 size={14} />
                      )}
                      <span>{reviewScope === "BRAND" ? "Show on Home" : "Approve Review"}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="radx-action-btn is-reject"
                      style={{ flex: 1 }}
                      disabled={busyId === r.id}
                      onClick={() => changeStatus(r.id, false)}
                    >
                      {busyId === r.id ? (
                        <Loader2 size={13} className="radx-spin" />
                      ) : (
                        <XCircle size={14} />
                      )}
                      <span>{reviewScope === "BRAND" ? "Hide from Home" : "Hide / Reject"}</span>
                    </button>
                  )}
                  {reviewScope === "BRAND" && (
                    <button
                      type="button"
                      className="radx-action-btn is-reject"
                      style={{ padding: "0 12px" }}
                      disabled={busyId === r.id}
                      onClick={() => handleDeleteBrandReview(r.id)}
                      title="Delete review"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="radx-table-wrap">
            <div className="radx-table-scroll">
              <table className="radx-table">
                <thead>
                  <tr>
                    <th>{reviewScope === "BRAND" ? "Customer" : "Product"}</th>
                    <th>Rating</th>
                    <th>Status</th>
                    <th>Comment</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pagination.paginatedItems.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>
                          {reviewScope === "BRAND" ? r.userName || "Customer" : r.productName}
                        </strong>
                        {(reviewScope === "BRAND" ? r.userEmail : r.unit) && (
                          <div style={{ fontSize: 11, color: "#766267" }}>
                            {reviewScope === "BRAND" ? r.userEmail : r.unit}
                          </div>
                        )}
                      </td>
                      <td>
                        <Stars rating={r.rating} size={13} />
                      </td>
                      <td>
                        <span
                          className={`radx-badge tone-${
                            r.approved ? "green" : "amber"
                          }`}
                        >
                          {r.approved ? "Approved" : "Pending"}
                        </span>
                      </td>
                      <td style={{ maxWidth: 320, color: "#4a3a3f" }}>
                        {r.comment ? `“${r.comment}”` : "—"}
                      </td>
                      <td>
                        {r.createdAt
                          ? new Date(r.createdAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td>
                        {!r.approved ? (
                          <button
                            type="button"
                            className="radx-action-btn is-approve"
                            disabled={busyId === r.id}
                            onClick={() => changeStatus(r.id, true)}
                          >
                            Approve
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="radx-action-btn is-reject"
                            disabled={busyId === r.id}
                            onClick={() => changeStatus(r.id, false)}
                          >
                            Reject
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="radx-mobile-cards">
              {pagination.paginatedItems.map((r) => (
                <article key={r.id} className="radx-card">
                  <div className="radx-card-head">
                    <strong>{r.productName}</strong>
                    <span
                      className={`radx-badge tone-${
                        r.approved ? "green" : "amber"
                      }`}
                    >
                      {r.approved ? "Approved" : "Pending"}
                    </span>
                  </div>
                  <div className="radx-card-body">
                    <Stars rating={r.rating} size={14} />
                    <p style={{ fontSize: "0.84rem", color: "#4a3a3f" }}>
                      {r.comment ? `“${r.comment}”` : "No comment."}
                    </p>
                  </div>
                  <div className="radx-card-foot">
                    <button
                      type="button"
                      className={`radx-action-btn ${
                        !r.approved ? "is-approve" : "is-reject"
                      }`}
                      style={{ width: "100%" }}
                      disabled={busyId === r.id}
                      onClick={() => changeStatus(r.id, !r.approved)}
                    >
                      {!r.approved ? "Approve Review" : "Hide / Reject"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
          label="reviews"
        />
      </div>
    </div>
  );
}
