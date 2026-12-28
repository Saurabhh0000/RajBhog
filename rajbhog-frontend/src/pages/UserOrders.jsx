import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CalendarDays,
  Eye,
  LayoutGrid,
  List,
  Package,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { getMyOrders, cancelOrder, requestReturn } from "../api/user/orderApi";
import { addReview } from "../api/user/reviewApi";
import UserReviewModal from "../pages/UserReviewModal";
import ReturnModal from "../pages/ReturnModal";
import CancelOrderModal from "../pages/CancelOrderModal";
import DeliveryRatingModal from "../components/DeliveryRatingModal";
import PageLoader from "../components/PageLoader";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import { getErrorMessage } from "../utils/getErrorMessage";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/UserPortal.css";

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "PLACED", label: "Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PACKED", label: "Packed" },
  { key: "OUT_FOR_DELIVERY", label: "On the way" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "RETURNS", label: "Returns" },
  { key: "RETURN_REQUESTED", label: "Return Req." },
  { key: "RETURN_APPROVED", label: "Approved" },
  { key: "PICKUP_SCHEDULED", label: "Pickup" },
  { key: "QC_PASSED", label: "Refunded" },
  { key: "QC_FAILED", label: "QC Failed" },
  { key: "CANCELLED", label: "Cancelled" },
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

function isOrderReturnEligible(order) {
  if (!order || order.orderStatus !== "DELIVERED") return false;
  if (typeof order.returnEligible === "boolean") return order.returnEligible;
  if (!order.deliveredAt) return false;
  const iso = String(order.deliveredAt);
  const delivered = new Date(/([zZ]|[+-]\d{2}:?\d{2})$/.test(iso) ? iso : `${iso}Z`);
  return Date.now() < delivered.getTime() + 24 * 60 * 60 * 1000;
}

function statusTone(s = "") {
  const k = s.toUpperCase();
  if (k === "DELIVERED" || k === "QC_PASSED") return "green";
  if (k === "CANCELLED" || k === "RETURN_REJECTED" || k === "QC_FAILED") return "rose";
  if (k === "RETURN_REQUESTED" || k === "PLACED") return "amber";
  if (k === "CONFIRMED" || k === "OUT_FOR_DELIVERY" || k === "RETURN_APPROVED" || k === "PICKUP_SCHEDULED") return "sky";
  if (k === "RETURN_PICKED_UP" || k === "PACKED") return "gold";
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

export default function UserOrders() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStatus = (() => {
    const raw = (searchParams.get("status") || "").toUpperCase();
    return FILTERS.some((f) => f.key === raw) ? raw : "ALL";
  })();

  const [orders, setOrders] = useState([]);
  const [rateRiderOrder, setRateRiderOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filter, setFilter] = useState(initialStatus);
  const [viewMode, setViewMode] = useState("list");
  const [reviewItem, setReviewItem] = useState(null);
  const [returnOrder, setReturnOrder] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const loadOrders = async () => {
    try {
      const res = await getMyOrders();
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error("Couldn't load your orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getMyOrders()
      .then((res) => {
        if (active) setOrders(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) toast.error("Couldn't load your orders");
      })
      .finally(() => {
        if (active) setLoading(false);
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

  const handleConfirmCancel = async (orderNumber) => {
    const prevOrders = orders;
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber ? { ...o, orderStatus: "CANCELLED" } : o,
      ),
    );
    setCancelTarget(null);
    toast.success(`Order #${orderNumber} cancelled`);
    try {
      await cancelOrder(orderNumber);
      loadOrders();
    } catch (e) {
      setOrders(prevOrders);
      toast.error(getErrorMessage(e, "Unable to cancel this order"));
    }
  };

  const filtered = useMemo(() => {
    const kw = debouncedSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const statusKey = (o.orderStatus || "").toUpperCase();
      const matchStatus =
        filter === "ALL" ||
        (filter === "RETURNS"
          ? RETURN_STATUSES.has(statusKey)
          : statusKey === filter);
      const matchSearch =
        !kw ||
        (o.orderNumber || "").toLowerCase().includes(kw) ||
        String(o.finalAmount || "").includes(kw);
      return matchStatus && matchSearch;
    });
  }, [orders, filter, debouncedSearch]);

  const pagination = usePagination(filtered, 6);

  const tabCount = (key) => {
    if (key === "ALL") return orders.length;
    if (key === "RETURNS") {
      return orders.filter((o) =>
        RETURN_STATUSES.has((o.orderStatus || "").toUpperCase()),
      ).length;
    }
    return orders.filter((o) => (o.orderStatus || "").toUpperCase() === key).length;
  };

  const deliveredCount = orders.filter(
    (o) => (o.orderStatus || "").toUpperCase() === "DELIVERED",
  ).length;
  const activeCount = orders.filter((o) =>
    ["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY"].includes(
      (o.orderStatus || "").toUpperCase(),
    ),
  ).length;

  if (loading) {
    return (
      <div className="rup-page">
        <PageLoader message="Loading your orders…" />
      </div>
    );
  }

  if (!orders.length) {
    return (
      <div className="rup-page">
        <EmptyState
          icon={ShoppingBag}
          eyebrow="No Orders Yet"
          title="You haven't placed an order yet"
          description="Once you place an order with RAJBHOG, you can track live delivery status, download invoices, and rate your rider right here."
          tips={[
            "Cash on Delivery, UPI, Cards & Wallet supported",
            "Live rider tracking within 10 km",
          ]}
          primaryAction={{
            label: "Browse Products",
            icon: <ShoppingBag size={15} />,
            onClick: () => navigate("/user/categories"),
          }}
          secondaryAction={{
            label: "Check Wallet & Offers",
            onClick: () => navigate("/user/wallet"),
          }}
        />
      </div>
    );
  }

  return (
    <div className="rup-page">
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Sparkles size={11} /> Order History
          </span>
          <h1 className="rup-title">
            My <em>Orders</em>
          </h1>
          <p className="rup-sub">
            {orders.length} orders · {activeCount} active · {deliveredCount}{" "}
            delivered
          </p>
        </div>
      </section>

      <section className="rup-toolbar">
        <div className="rup-search">
          <Search size={15} className="rup-search-ico" />
          <input
            type="text"
            placeholder="Search order number or amount…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="rup-search-clear"
              onClick={() => setSearch("")}
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="rup-view-toggle">
          <button
            type="button"
            className={`rup-view-btn ${viewMode === "list" ? "is-active" : ""}`}
            onClick={() => setViewMode("list")}
            title="List view"
          >
            <List size={15} />
          </button>
          <button
            type="button"
            className={`rup-view-btn ${viewMode === "grid" ? "is-active" : ""}`}
            onClick={() => setViewMode("grid")}
            title="Grid view"
          >
            <LayoutGrid size={15} />
          </button>
        </div>

        <div className="rup-pills" style={{ width: "100%" }}>
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`rup-pill ${filter === f.key ? "is-active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              <span>{f.label}</span>
              <span className="rup-pill-count">{tabCount(f.key)}</span>
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          eyebrow="No Matches"
          title="No orders match these filters"
          description="We couldn't find any orders matching your current search or status tab."
          tips={[
            "Check your order number spelling",
            "Switch back to the All tab",
          ]}
          primaryAction={{
            label: "Clear Filters",
            onClick: () => {
              setFilter("ALL");
              setSearch("");
            },
          }}
          secondaryAction={{
            label: "Browse Products",
            onClick: () => navigate("/user/categories"),
          }}
        />
      ) : (
        <div className={viewMode === "grid" ? "rup-grid" : "rup-list"}>
          {pagination.paginatedItems.map((order) => {
            const status = (order.orderStatus || "").toUpperCase();
            const isDelivered = status === "DELIVERED";
            const canCancel = ["PLACED", "CONFIRMED"].includes(status);
            const canReturn = isOrderReturnEligible(order);
            const hasItems = order.items?.length > 0;

            return (
              <article key={order.orderNumber} className="rup-card">
                <div className="rup-card-head">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 9,
                      minWidth: 0,
                    }}
                  >
                    <span
                      className="rup-stat-ico tone-maroon"
                      style={{ width: 34, height: 34, borderRadius: 10 }}
                    >
                      <Package size={16} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontFamily: "ui-monospace, monospace",
                          fontWeight: 800,
                          fontSize: "0.86rem",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        #{order.orderNumber}
                      </div>
                      <small
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          color: "#766267",
                          fontSize: 11,
                        }}
                      >
                        <CalendarDays size={11} /> {fmtDate(order.createdAt)}
                      </small>
                    </div>
                  </div>
                  <span className={`rup-badge tone-${statusTone(status)}`}>
                    {status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="rup-kv">
                  <span>Order Amount</span>
                  <strong style={{ fontSize: "1.08rem" }}>
                    ₹{Number(order.finalAmount || 0).toLocaleString("en-IN")}
                  </strong>
                </div>

                <div className="rup-card-foot">
                  <button
                    type="button"
                    className="rup-btn-outline"
                    style={{ minHeight: 34, padding: "0 13px", fontSize: 12 }}
                    onClick={() =>
                      navigate(`/user/orders/${order.orderNumber}`)
                    }
                  >
                    <Eye size={13} />
                    <span>View</span>
                  </button>

                  {canCancel && (
                    <button
                      type="button"
                      className="rup-btn-danger"
                      style={{ minHeight: 34, padding: "0 13px", fontSize: 12 }}
                      onClick={() => setCancelTarget(order)}
                    >
                      <Trash2 size={13} />
                      <span>Cancel</span>
                    </button>
                  )}

                  {isDelivered && order.deliveryPartner && !order.deliveryRating && (
                    <button
                      type="button"
                      className="rup-btn-gold"
                      style={{ minHeight: 34, padding: "0 13px", fontSize: 12 }}
                      onClick={() => setRateRiderOrder(order)}
                    >
                      <Star size={13} />
                      <span>Rate Rider</span>
                    </button>
                  )}

                  {isDelivered && hasItems && (
                    <button
                      type="button"
                      className="rup-btn-gold"
                      style={{ minHeight: 34, padding: "0 13px", fontSize: 12 }}
                      onClick={() => setReviewItem(order.items[0].id)}
                    >
                      <Star size={13} />
                      <span>Review</span>
                    </button>
                  )}

                  {canReturn && (
                    <button
                      type="button"
                      className="rup-btn-outline"
                      style={{ minHeight: 34, padding: "0 13px", fontSize: 12 }}
                      onClick={() => setReturnOrder(order.orderNumber)}
                    >
                      <RotateCcw size={13} />
                      <span>Return</span>
                    </button>
                  )}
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
        label="orders"
      />

      {cancelTarget && (
        <CancelOrderModal
          order={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onConfirm={handleConfirmCancel}
        />
      )}

      {returnOrder && (
        <ReturnModal
          orderNumber={returnOrder}
          onClose={() => setReturnOrder(null)}
          onSubmit={async (reason) => {
            const targetOrder = returnOrder;
            const prevOrders = orders;
            setOrders((prev) =>
              prev.map((o) =>
                o.orderNumber === targetOrder
                  ? { ...o, orderStatus: "RETURN_REQUESTED" }
                  : o,
              ),
            );
            setReturnOrder(null);
            toast.success("Return request submitted");
            try {
              await requestReturn(targetOrder, reason);
              loadOrders();
            } catch (e) {
              setOrders(prevOrders);
              setReturnOrder(targetOrder);
              toast.error(
                getErrorMessage(e, "Failed to submit return request"),
              );
              throw e;
            }
          }}
        />
      )}

      {reviewItem && (
        <UserReviewModal
          orderItemId={reviewItem}
          onClose={() => setReviewItem(null)}
          onSubmit={async (data) => {
            const targetItemId = reviewItem;
            const prevOrders = orders;
            setOrders((prev) =>
              prev.map((o) => ({
                ...o,
                items: Array.isArray(o.items)
                  ? o.items.map((it) =>
                      it.id === targetItemId ? { ...it, reviewed: true } : it,
                    )
                  : o.items,
              })),
            );
            setReviewItem(null);
            toast.success("Thank you! Your review has been submitted");
            try {
              await addReview(data);
              loadOrders();
            } catch (err) {
              setOrders(prevOrders);
              setReviewItem(targetItemId);
              toast.error(getErrorMessage(err, "Unable to submit review"));
            }
          }}
        />
      )}
      {rateRiderOrder && (
        <DeliveryRatingModal
          order={rateRiderOrder}
          onRated={(updatedOrder) => {
            if (updatedOrder?.orderNumber) {
              setOrders((prev) =>
                prev.map((o) =>
                  o.orderNumber === updatedOrder.orderNumber
                    ? { ...o, ...updatedOrder }
                    : o,
                ),
              );
            }
            setRateRiderOrder(null);
            loadOrders();
          }}
          onClose={() => setRateRiderOrder(null)}
        />
      )}
    </div>
  );
}
