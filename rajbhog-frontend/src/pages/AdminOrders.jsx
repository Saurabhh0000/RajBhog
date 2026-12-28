import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import PageLoader from "../components/PageLoader";
import AdminSelect from "../components/AdminSelect";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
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
  Download,
  Hash,
  IndianRupee,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  User,
  X,
  XCircle,
} from "lucide-react";
import {
  fetchAllOrders,
  fetchOrderReceipt,
  handleReturnDecision,
  updateOrderStatus,
  updatePaymentStatus,
} from "../api/admin/adminOrderApi";
import {
  assignDeliveryBoyToOrder,
  fetchDeliveryBoys,
} from "../api/admin/adminDeliveryApi";
import { getErrorMessage, getErrorMessageAsync } from "../utils/getErrorMessage";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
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
    tone: "sky",
  },
  {
    key: "PICKUP_SCHEDULED",
    label: "Pickup Scheduled",
    icon: Truck,
    tone: "indigo",
  },
  {
    key: "RETURN_PICKED_UP",
    label: "Picked Up (QC)",
    icon: Package,
    tone: "orange",
  },
  {
    key: "QC_PASSED",
    label: "QC Passed & Refunded",
    icon: CheckCircle2,
    tone: "emerald",
  },
  {
    key: "QC_FAILED",
    label: "QC Failed",
    icon: XCircle,
    tone: "rose",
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
  "PICKUP_SCHEDULED",
  "RETURN_PICKED_UP",
  "QC_PASSED",
  "QC_FAILED",
  "RETURN_REJECTED",
]);

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("default");
  const [viewMode, setViewMode] = useState("grid");

  const [busyOrder, setBusyOrder] = useState(null);
  const [busyPayment, setBusyPayment] = useState(null);
  const [busyReceipt, setBusyReceipt] = useState(null);
  const [busyAssign, setBusyAssign] = useState(null);
  const [deliveryBoys, setDeliveryBoys] = useState([]);
  const [receiptModal, setReceiptModal] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    if (!receiptModal) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        URL.revokeObjectURL(receiptModal.url);
        setReceiptModal(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [receiptModal]);

  /* Initial load */
  useEffect(() => {
    let active = true;
    fetchAllOrders()
      .then((res) => {
        if (active) setOrders(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        if (active) toast.error(getErrorMessage(err, "Failed to load orders"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    fetchDeliveryBoys()
      .then((res) => {
        if (active) setDeliveryBoys(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        // Non-blocking: orders page still works without riders
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAssignRider = async (orderNumber, deliveryBoyId) => {
    if (deliveryBoyId) {
      const selectedRider = deliveryBoys.find(
        (r) => String(r.id) === String(deliveryBoyId),
      );
      if (selectedRider && !selectedRider.active) {
        toast.error(
          `${selectedRider.fullName || "Selected delivery partner"} is inactive and cannot be assigned.`,
        );
        return;
      }
      if (selectedRider && !selectedRider.onDuty) {
        toast.error(
          `${selectedRider.fullName || "Selected delivery partner"} is currently offline. Please select an active (On Duty) partner.`,
        );
        return;
      }
    }

    try {
      setBusyAssign(orderNumber);
      await assignDeliveryBoyToOrder(
        orderNumber,
        deliveryBoyId ? Number(deliveryBoyId) : null,
      );
      toast.success(
        deliveryBoyId
          ? `Assigned delivery partner to #${orderNumber}`
          : `Unassigned delivery partner from #${orderNumber}`,
      );
      await refreshOrders();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to assign delivery partner"));
    } finally {
      setBusyAssign(null);
    }
  };

  const refreshOrders = async () => {
    try {
      setRefreshing(true);
      const res = await fetchAllOrders();
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to refresh orders"));
    } finally {
      setRefreshing(false);
    }
  };

  useLiveUpdates(
    [
      "ORDER_PLACED",
      "ORDER_STATUS",
      "ORDER_ASSIGNED",
      "PAYMENT_UPDATED",
      "RETURN_REQUESTED",
      "RETURN_PICKED_UP",
      "QC_PASSED",
      "QC_FAILED",
      "RIDER_UPDATED",
    ],
    () => {
      fetchAllOrders()
        .then((res) => setOrders(Array.isArray(res.data) ? res.data : []))
        .catch(() => {});
      fetchDeliveryBoys()
        .then((res) => setDeliveryBoys(Array.isArray(res.data) ? res.data : []))
        .catch(() => {});
    },
  );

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
    const q = debouncedSearch.trim().toLowerCase();
    const list = orders.filter((o) => {
      const matchSearch =
        !q ||
        (o.orderNumber || "").toLowerCase().includes(q) ||
        (o.customerName || "").toLowerCase().includes(q) ||
        (o.customerEmail || "").toLowerCase().includes(q) ||
        (o.customerPhone || "").toLowerCase().includes(q) ||
        (o.transactionId || "").toLowerCase().includes(q);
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
  }, [orders, debouncedSearch, orderFilter, paymentFilter, sortBy]);

  const pagination = usePagination(filtered, 6);

  /* Actions */
  const handleOrderStatus = async (orderNumber, status, notes) => {
    const targetOrder = orders.find((o) => o.orderNumber === orderNumber);
    if (status === "OUT_FOR_DELIVERY" && targetOrder) {
      if (!targetOrder.deliveryBoyId && !targetOrder.deliveryBoyName) {
        toast.error(
          "Please assign an online delivery rider first before marking the order Out for Delivery.",
        );
        return;
      }
      const assignedRider = deliveryBoys.find(
        (r) => String(r.id) === String(targetOrder.deliveryBoyId),
      );
      if (assignedRider && (!assignedRider.active || !assignedRider.onDuty)) {
        toast.error(
          `${assignedRider.fullName || "Assigned delivery partner"} is currently offline. Please assign an online (On Duty) rider first.`,
        );
        return;
      }
    }

    const prevOrders = orders;
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber
          ? {
              ...o,
              orderStatus: status,
              ...(status === "QC_PASSED" ? { paymentStatus: "REFUNDED" } : {}),
            }
          : o,
      ),
    );
    toast.success(
      status === "QC_PASSED"
        ? `QC Passed! Order #${orderNumber} refunded to wallet.`
        : `Order #${orderNumber} → ${STATUS_MAP[status]?.label || status}`,
    );
    try {
      setBusyOrder(orderNumber);
      if (
        status === "RETURN_APPROVED" ||
        status === "RETURN_REJECTED" ||
        status === "PICKUP_SCHEDULED" ||
        status === "RETURN_PICKED_UP" ||
        status === "QC_PASSED" ||
        status === "QC_FAILED"
      ) {
        await handleReturnDecision(orderNumber, status, notes);
      } else {
        await updateOrderStatus(orderNumber, status);
      }
      fetchAllOrders()
        .then((res) => {
          if (Array.isArray(res.data)) setOrders(res.data);
        })
        .catch(() => {});
    } catch (e) {
      setOrders(prevOrders);
      toast.error(getErrorMessage(e, "Unable to update order status"));
    } finally {
      setBusyOrder(null);
    }
  };

  const handlePaymentStatus = async (orderNumber, status) => {
    const prevOrders = orders;
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber ? { ...o, paymentStatus: status } : o,
      ),
    );
    toast.success(
      status === "REFUNDED"
        ? `Order #${orderNumber} refunded to customer wallet`
        : `Payment for #${orderNumber} marked as ${status}`,
    );
    try {
      setBusyPayment(orderNumber);
      await updatePaymentStatus(orderNumber, status);
      fetchAllOrders()
        .then((res) => {
          if (Array.isArray(res.data)) setOrders(res.data);
        })
        .catch(() => {});
    } catch (e) {
      setOrders(prevOrders);
      toast.error(getErrorMessage(e, "Unable to update payment status"));
    } finally {
      setBusyPayment(null);
    }
  };

  const handleOpenReceipt = async (orderNumber) => {
    try {
      setBusyReceipt(orderNumber);
      const res = await fetchOrderReceipt(orderNumber);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setReceiptModal({ orderNumber, url });
    } catch (err) {
      toast.error(
        await getErrorMessageAsync(err, "Failed to generate packing receipt"),
      );
    } finally {
      setBusyReceipt(null);
    }
  };

  const closeReceiptModal = () => {
    if (receiptModal?.url) URL.revokeObjectURL(receiptModal.url);
    setReceiptModal(null);
  };

  const printReceipt = () => {
    if (!receiptModal?.url) return;
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.src = receiptModal.url;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    };
  };

  const downloadReceipt = () => {
    if (!receiptModal?.url) return;
    const link = document.createElement("a");
    link.href = receiptModal.url;
    link.download = `receipt_${receiptModal.orderNumber}.pdf`;
    link.click();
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
    pagination.setPage(1);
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
          <PageLoader message="Loading orders…" />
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
          <>
            <div className="rao-grid">
              {pagination.paginatedItems.map((o) => (
                <OrderCard
                  key={o.orderNumber}
                  order={o}
                  copied={copiedId === o.orderNumber}
                  busyOrder={busyOrder === o.orderNumber}
                  busyPayment={busyPayment === o.orderNumber}
                  busyReceipt={busyReceipt === o.orderNumber}
                  onCopy={() => handleCopyOrderNo(o.orderNumber)}
                  onStatusChange={handleOrderStatus}
                  onPaymentChange={handlePaymentStatus}
                  onPrintReceipt={() => handleOpenReceipt(o.orderNumber)}
                  deliveryBoys={deliveryBoys}
                  busyAssign={busyAssign === o.orderNumber}
                  onAssignRider={handleAssignRider}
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
              label="orders"
            />
          </>
        ) : (
          <>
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
                    {pagination.paginatedItems.map((o) => (
                      <OrderRow
                        key={o.orderNumber}
                        order={o}
                        copied={copiedId === o.orderNumber}
                        busyOrder={busyOrder === o.orderNumber}
                        busyPayment={busyPayment === o.orderNumber}
                        busyReceipt={busyReceipt === o.orderNumber}
                        onCopy={() => handleCopyOrderNo(o.orderNumber)}
                        onStatusChange={handleOrderStatus}
                        onPaymentChange={handlePaymentStatus}
                        onPrintReceipt={() => handleOpenReceipt(o.orderNumber)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rao-mobile-cards">
                {pagination.paginatedItems.map((o) => (
                  <OrderCard
                    key={o.orderNumber}
                    order={o}
                    copied={copiedId === o.orderNumber}
                    busyOrder={busyOrder === o.orderNumber}
                    busyPayment={busyPayment === o.orderNumber}
                    busyReceipt={busyReceipt === o.orderNumber}
                    onCopy={() => handleCopyOrderNo(o.orderNumber)}
                    onStatusChange={handleOrderStatus}
                    onPaymentChange={handlePaymentStatus}
                    onPrintReceipt={() => handleOpenReceipt(o.orderNumber)}
                    deliveryBoys={deliveryBoys}
                    busyAssign={busyAssign === o.orderNumber}
                    onAssignRider={handleAssignRider}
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
              label="orders"
            />
          </>
        )}
      </div>

      {/* ══ PACKING RECEIPT PREVIEW MODAL (4x6" Thermal / A4 printable) ══ */}
      {receiptModal && (
        <div
          className="rao-modal-backdrop"
          onClick={closeReceiptModal}
          role="dialog"
          aria-modal="true"
          aria-label={`Packing receipt for order ${receiptModal.orderNumber}`}
        >
          <div className="rao-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="rao-modal-head">
              <div>
                <h3>Packing Slip &amp; Shipping Label</h3>
                <small>
                  Order #{receiptModal.orderNumber} · A4 Tax Invoice &amp; Shipping Label
                </small>
              </div>
              <button
                type="button"
                className="rao-modal-close"
                onClick={closeReceiptModal}
                aria-label="Close receipt preview"
              >
                <X size={16} />
              </button>
            </div>
            <iframe
              src={receiptModal.url}
              className="rao-modal-frame"
              title="Packing Receipt Preview"
            />
            <div className="rao-modal-foot">
              <button
                type="button"
                className="rao-modal-btn"
                onClick={printReceipt}
              >
                <Printer size={15} /> Print Label
              </button>
              <button
                type="button"
                className="rao-modal-btn is-primary"
                onClick={downloadReceipt}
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

const RETURN_LOCKED_PAY = new Set([
  "RETURN_REQUESTED",
  "RETURN_APPROVED",
  "PICKUP_SCHEDULED",
  "RETURN_PICKED_UP",
  "QC_FAILED",
]);

/* Helper to keep Mark Paid / Refund button state strictly synced with backend rules */
function getPayAction(o) {
  if (o.paymentStatus === "REFUNDED") {
    return { label: "Refunded", next: null, disabled: true };
  }
  if (RETURN_LOCKED_PAY.has(o.orderStatus) && o.paymentStatus === "PAID") {
    return { label: "Awaiting QC", next: null, disabled: true };
  }
  if (o.paymentStatus === "PAID") {
    return { label: "Refund", next: "REFUNDED", disabled: false };
  }
  if (o.orderStatus === "CANCELLED") {
    return { label: "Cancelled", next: null, disabled: true };
  }
  return { label: "Mark Paid", next: "PAID", disabled: false };
}

/* ══ ORDER CARD ══ */
function OrderCard({
  order: o,
  copied,
  busyOrder,
  busyPayment,
  busyReceipt,
  busyAssign,
  deliveryBoys = [],
  onCopy,
  onStatusChange,
  onPaymentChange,
  onPrintReceipt,
  onAssignRider,
}) {
  const [openMenu, setOpenMenu] = useState(false);
  const cfg = STATUS_MAP[o.orderStatus] || ORDER_STATUSES[0];
  const StatusIcon = cfg.icon;
  const payKey = (o.paymentStatus || "PENDING").toLowerCase();
  const payAction = getPayAction(o);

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
        <div className="rao-cust-box">
          <div className="rao-cust-line">
            <User size={13} />
            <strong className="rao-cust-name">
              {o.customerName || "Customer"}
            </strong>
          </div>
          {o.customerPhone && (
            <div className="rao-cust-line">
              <Phone size={12} />
              <a href={`tel:${o.customerPhone}`}>{o.customerPhone}</a>
            </div>
          )}
          <div className="rao-cust-line">
            <Mail size={12} />
            <span title={o.customerEmail}>{o.customerEmail}</span>
          </div>
          {o.deliveryAddress && (
            <div className="rao-cust-line">
              <MapPin size={12} />
              <span>{o.deliveryAddress}</span>
            </div>
          )}
        </div>

        <div className="rao-meta-split">
          <div className="rao-info-row">
            <span className="rao-info-ico is-amt">
              <IndianRupee size={14} />
            </span>
            <div className="rao-info-text">
              <small>Amount · {o.items?.length || 0} item(s)</small>
              <strong className="rao-amt">
                ₹{Number(o.finalAmount || 0).toLocaleString("en-IN")}
              </strong>
              {o.paymentMethod && (
                <span className="rao-method-chip" style={{ marginTop: 4 }}>
                  {String(o.paymentMethod).replace(/_/g, " ")}
                </span>
              )}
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

      {o.orderStatus === "RETURN_APPROVED" && (
        <div className="rao-return-strip">
          <span>Ready for return pickup</span>
          <div className="rao-return-btns">
            <button
              type="button"
              className="rao-ret-btn is-approve"
              disabled={busyOrder}
              onClick={() => onStatusChange(o.orderNumber, "PICKUP_SCHEDULED")}
            >
              Schedule Pickup
            </button>
          </div>
        </div>
      )}

      {(o.orderStatus === "PICKUP_SCHEDULED" ||
        o.orderStatus === "RETURN_PICKED_UP") && (
        <div className="rao-return-strip" style={{ flexWrap: "wrap", gap: 6 }}>
          <span>
            {o.orderStatus === "PICKUP_SCHEDULED"
              ? "Pickup / Quality Check"
              : "Store Quality Check"}
          </span>
          <div className="rao-return-btns" style={{ flexWrap: "wrap" }}>
            {o.orderStatus === "PICKUP_SCHEDULED" && (
              <button
                type="button"
                className="rao-ret-btn"
                disabled={busyOrder}
                onClick={() => onStatusChange(o.orderNumber, "RETURN_PICKED_UP")}
              >
                Picked Up
              </button>
            )}
            <button
              type="button"
              className="rao-ret-btn is-approve"
              disabled={busyOrder}
              onClick={() =>
                onStatusChange(
                  o.orderNumber,
                  "QC_PASSED",
                  "Verified in good condition at pickup/store.",
                )
              }
            >
              QC Pass &amp; Refund
            </button>
            <button
              type="button"
              className="rao-ret-btn is-reject"
              disabled={busyOrder}
              onClick={() =>
                onStatusChange(
                  o.orderNumber,
                  "QC_FAILED",
                  "Item failed quality inspection at pickup.",
                )
              }
            >
              QC Fail
            </button>
          </div>
        </div>
      )}

      <div className="rao-card-foot" style={{ flexDirection: "column", gap: 8 }}>
        {deliveryBoys.length > 0 &&
          (o.orderStatus === "PACKED" ||
            o.orderStatus === "RETURN_APPROVED" ||
            o.orderStatus === "PICKUP_SCHEDULED" ||
            o.orderStatus === "RETURN_PICKED_UP") && (
            <div
              className="rao-assign-wrap"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 5,
                width: "100%",
                padding: "8px 10px",
                borderRadius: 12,
                background: "#fcf8f2",
                border: "1px solid #eadfce",
              }}
            >
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "#6d1431",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <Truck size={12} />
                <span>
                  {o.orderStatus === "PACKED"
                    ? "Assign Delivery Partner"
                    : "Assign Return Pickup Partner"}
                </span>
              </span>
              <AdminSelect
                icon={Truck}
                fullWidth
                disabled={busyAssign}
                value={o.deliveryBoyId ? String(o.deliveryBoyId) : ""}
                ariaLabel="Assign delivery partner"
                options={[
                  { value: "", label: "Select delivery partner…" },
                  ...deliveryBoys
                    .filter((r) => r.active || r.id === o.deliveryBoyId)
                    .map((r) => ({
                      value: String(r.id),
                      label: `${r.fullName}${r.active ? (r.onDuty ? " · On Duty" : " · Offline") : " (Inactive)"}`,
                      dot: r.active ? (r.onDuty ? "green" : "amber") : "rose",
                    })),
                ]}
                onChange={(val) => onAssignRider(o.orderNumber, val)}
              />
            </div>
          )}

        {o.deliveryBoyName &&
          (o.orderStatus === "OUT_FOR_DELIVERY" ||
            o.orderStatus === "DELIVERED" ||
            o.orderStatus === "QC_PASSED" ||
            o.orderStatus === "QC_FAILED") && (
            <div
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                color: o.orderStatus === "OUT_FOR_DELIVERY" ? "#0369a1" : "#15803d",
                background: o.orderStatus === "OUT_FOR_DELIVERY" ? "#f0f9ff" : "#ecfdf3",
                border:
                  o.orderStatus === "OUT_FOR_DELIVERY"
                    ? "1px solid #bae6fd"
                    : "1px solid #bbf7d0",
                borderRadius: 10,
                padding: "6px 10px",
                display: "flex",
                alignItems: "center",
                gap: 6,
                width: "100%",
              }}
            >
              <Truck size={13} style={{ flexShrink: 0 }} />
              <span>
                {o.orderStatus === "OUT_FOR_DELIVERY" ? "Out with " : "Handled by "}
                {o.deliveryBoyName}
              </span>
            </div>
          )}

        <div className="rao-card-actions">
          <div className="rao-card-sel">
            <StatusDropdown
              value={o.orderStatus}
              disabled={busyOrder}
              onOpenChange={setOpenMenu}
              onChange={(next) => onStatusChange(o.orderNumber, next)}
            />
          </div>
        </div>

        <div className="rao-card-actions">
          <button
            type="button"
            className="rao-receipt-btn"
            style={{ flex: 1 }}
            disabled={busyReceipt}
            onClick={onPrintReceipt}
          >
            {busyReceipt ? (
              <Loader2 size={13} className="rao-spin" />
            ) : (
              <Printer size={13} />
            )}
            <span>Print Receipt</span>
          </button>

          <button
            type="button"
            className={`rao-pay-btn is-${payKey}`}
            style={{ flex: 1 }}
            disabled={busyPayment || payAction.disabled}
            onClick={() =>
              payAction.next && onPaymentChange(o.orderNumber, payAction.next)
            }
          >
            {busyPayment ? (
              <Loader2 size={13} className="rao-spin" />
            ) : (
              <CreditCard size={13} />
            )}
            <span>{payAction.label}</span>
          </button>
        </div>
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
  busyReceipt,
  onCopy,
  onStatusChange,
  onPaymentChange,
  onPrintReceipt,
}) {
  const [openMenu, setOpenMenu] = useState(false);
  const cfg = STATUS_MAP[o.orderStatus] || ORDER_STATUSES[0];
  const StatusIcon = cfg.icon;
  const payKey = (o.paymentStatus || "PENDING").toLowerCase();
  const payAction = getPayAction(o);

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
        <div className="rao-td-cust">
          <strong>{o.customerName || "Customer"}</strong>
          {o.customerPhone && <small>{o.customerPhone}</small>}
          <small title={o.customerEmail}>{o.customerEmail}</small>
        </div>
      </td>

      <td>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <strong className="rao-amt">
            ₹{Number(o.finalAmount || 0).toLocaleString("en-IN")}
          </strong>
          {o.paymentMethod && (
            <span className="rao-method-chip">
              {String(o.paymentMethod).replace(/_/g, " ")}
            </span>
          )}
        </div>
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
        <div className="rao-td-pay" style={{ flexWrap: "wrap" }}>
          <span className={`rao-pay-pill is-${payKey}`}>
            <i /> {o.paymentStatus}
          </span>
          <button
            type="button"
            className={`rao-pay-btn is-${payKey} is-compact`}
            disabled={busyPayment || payAction.disabled}
            onClick={() =>
              payAction.next && onPaymentChange(o.orderNumber, payAction.next)
            }
          >
            {busyPayment ? (
              <Loader2 size={12} className="rao-spin" />
            ) : (
              payAction.label
            )}
          </button>
          <button
            type="button"
            className="rao-receipt-btn is-compact"
            disabled={busyReceipt}
            onClick={onPrintReceipt}
            title="Print packing receipt"
          >
            {busyReceipt ? (
              <Loader2 size={12} className="rao-spin" />
            ) : (
              <Printer size={12} />
            )}
            <span>Receipt</span>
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
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 214 });
  const ref = useRef(null);
  const menuRef = useRef(null);
  const active = STATUS_MAP[value] || ORDER_STATUSES[0];

  const computeMenuPosition = () => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, 214);
    const estHeight = 270;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estHeight + 16 && rect.top > estHeight + 16;
    const top = openUpward
      ? Math.max(12, rect.top - estHeight - 6)
      : rect.bottom + 6;
    const left = Math.min(
      Math.max(12, rect.left),
      Math.max(12, window.innerWidth - menuWidth - 12),
    );
    setMenuPos({ top, left, width: menuWidth });
  };

  const updateOpen = (next) => {
    const val = typeof next === "function" ? next(open) : next;
    if (val) computeMenuPosition();
    setOpen(val);
    onOpenChange?.(val);
  };

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (
        ref.current &&
        !ref.current.contains(e.target) &&
        (!menuRef.current || !menuRef.current.contains(e.target))
      ) {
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
    const onReposition = () => {
      setOpen(false);
      onOpenChange?.(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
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

      {open &&
        createPortal(
          <div
            ref={menuRef}
            className="rao-sdd-menu is-portal"
            role="listbox"
            aria-label="Order status options"
            style={{
              position: "fixed",
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              zIndex: 1800,
            }}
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
          </div>,
          document.body,
        )}
    </div>
  );
}
