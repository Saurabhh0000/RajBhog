import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  ExternalLink,
  IndianRupee,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  Package,
  Phone,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import {
  collectCodOrderPayment,
  fetchAssignedOrders,
  fetchDeliveryDashboard,
  fetchRiderAttendance,
  markOrderDelivered,
  markReturnOrderPickedUp,
  riderCheckIn,
  riderCheckOut,
  startOrderDelivery,
  submitReturnQualityCheck,
  updateRiderLocation,
} from "../api/delivery/deliveryApi";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { getErrorMessage } from "../utils/getErrorMessage";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/DeliveryDashboard.css";

const TABS = [
  { key: "deliveries", label: "Deliveries" },
  { key: "pickups", label: "Return Pickups" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All Tasks" },
];

const DELIVERY_ACTIVE_STATUSES = new Set([
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "OUT_FOR_DELIVERY",
]);

const PICKUP_ACTIVE_STATUSES = new Set([
  "RETURN_APPROVED",
  "PICKUP_SCHEDULED",
  "RETURN_PICKED_UP",
]);

const COMPLETED_STATUSES = new Set([
  "DELIVERED",
  "QC_PASSED",
  "QC_FAILED",
  "CANCELLED",
]);

const STORE_UPI_ID = import.meta.env.VITE_STORE_UPI_ID || "rajbhogstore@upi";

function badgeTone(status = "") {
  const s = status.toUpperCase();
  if (s === "DELIVERED" || s === "QC_PASSED") return "green";
  if (s === "OUT_FOR_DELIVERY") return "sky";
  if (
    s === "PICKUP_SCHEDULED" ||
    s === "RETURN_PICKED_UP" ||
    s === "RETURN_APPROVED"
  ) {
    return "violet";
  }
  if (s === "QC_FAILED" || s === "CANCELLED") return "rose";
  return "amber";
}

function fmtDateTime(val) {
  if (!val) return "—";
  const str = String(val).trim();
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(str);
  const d = new Date(hasZone ? str : `${str}Z`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function fmtINR(val) {
  return `₹${Number(val || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function DeliveryDashboard({ defaultTab = "deliveries" }) {
  const outlet = useOutletContext() || {};
  const { setRiderProfile, refreshProfile } = outlet;

  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [todayAtt, setTodayAtt] = useState(null);
  const [attBusy, setAttBusy] = useState(false);

  const [tab, setTab] = useState(defaultTab);
  const [search, setSearch] = useState("");
  const [expandedItems, setExpandedItems] = useState({});
  const [busyOrder, setBusyOrder] = useState(null);

  // Payment / Delivery modal (4-digit OTP + Cash OR UPI QR collection)
  const [payModal, setPayModal] = useState(null); // { order, deliverAfter }
  const [payMode, setPayMode] = useState("CASH");
  const [payRef, setPayRef] = useState("");
  const [payConfirmed, setPayConfirmed] = useState(false);
  const [otpDigits, setOtpDigits] = useState(["", "", "", ""]);

  // Return Quality Check modal
  const [qcModal, setQcModal] = useState(null);
  const [qcPassed, setQcPassed] = useState(true);
  const [qcNotes, setQcNotes] = useState("");

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const loadAll = useCallback((isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    Promise.all([
      fetchDeliveryDashboard(),
      fetchAssignedOrders(),
      fetchRiderAttendance(),
    ])
      .then(([dashRes, ordersRes, attRes]) => {
        setDashboard(dashRes.data || null);
        setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
        const d = new Date();
        const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
          2,
          "0",
        )}-${String(d.getDate()).padStart(2, "0")}`;
        const list = Array.isArray(attRes.data) ? attRes.data : [];
        setTodayAtt(list.find((r) => r.attendanceDate === todayStr) || null);
      })
      .catch((err) =>
        toast.error(getErrorMessage(err, "Unable to load delivery tasks")),
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchDeliveryDashboard(),
      fetchAssignedOrders(),
      fetchRiderAttendance(),
    ])
      .then(([dashRes, ordersRes, attRes]) => {
        if (!active) return;
        setDashboard(dashRes.data || null);
        setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
        const d = new Date();
        const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
          2,
          "0",
        )}-${String(d.getDate()).padStart(2, "0")}`;
        const list = Array.isArray(attRes.data) ? attRes.data : [];
        setTodayAtt(list.find((r) => r.attendanceDate === todayStr) || null);
      })
      .catch((err) => {
        if (active) {
          toast.error(getErrorMessage(err, "Unable to load delivery tasks"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useLiveUpdates(
    [
      "DELIVERY_ASSIGNED",
      "RETURN_ASSIGNED",
      "ORDER_STATUS",
      "PAYMENT_UPDATED",
      "PAYOUT_CREDITED",
      "QC_PASSED",
      "QC_FAILED",
    ],
    () => {
      Promise.all([fetchDeliveryDashboard(), fetchAssignedOrders()])
        .then(([dashRes, ordersRes]) => {
          setDashboard(dashRes.data || null);
          setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
        })
        .catch(() => {});
    },
  );

  const isCheckedIn = Boolean(todayAtt?.checkInAt && !todayAtt?.checkOutAt);

  const handleToggleAttendance = async () => {
    setAttBusy(true);
    try {
      if (!isCheckedIn) {
        await riderCheckIn();
        toast.success("Attendance marked Present! You are now On Duty.");
      } else {
        await riderCheckOut();
        toast.success("Checked out! Shift attendance saved.");
      }
      loadAll(true);
      refreshProfile?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update attendance"));
    } finally {
      setAttBusy(false);
    }
  };

  const handleUpdateGps = () => {
    if (!navigator.geolocation) {
      toast.error("GPS not supported in this browser");
      return;
    }
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await updateRiderLocation(
            pos.coords.latitude,
            pos.coords.longitude,
          );
          if (setRiderProfile) setRiderProfile(res.data || null);
          toast.success("Live GPS location updated for customers!");
          loadAll(true);
        } catch (err) {
          toast.error(getErrorMessage(err, "Could not update GPS location"));
        } finally {
          setLocBusy(false);
        }
      },
      () => {
        toast.error("Location permission denied. Please enable GPS.");
        setLocBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const counts = useMemo(() => {
    let deliveries = 0;
    let pickups = 0;
    let completed = 0;
    for (const o of orders) {
      const s = String(o.orderStatus || "").toUpperCase();
      if (DELIVERY_ACTIVE_STATUSES.has(s)) deliveries += 1;
      else if (PICKUP_ACTIVE_STATUSES.has(s)) pickups += 1;
      else if (COMPLETED_STATUSES.has(s)) completed += 1;
    }
    return { deliveries, pickups, completed, all: orders.length };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const s = String(o.orderStatus || "").toUpperCase();
      if (tab === "deliveries" && !DELIVERY_ACTIVE_STATUSES.has(s)) return false;
      if (tab === "pickups" && !PICKUP_ACTIVE_STATUSES.has(s)) return false;
      if (tab === "completed" && !COMPLETED_STATUSES.has(s)) return false;
      if (!q) return true;
      return (
        String(o.orderNumber || "").toLowerCase().includes(q) ||
        String(o.customerName || "").toLowerCase().includes(q) ||
        String(o.customerPhone || "").toLowerCase().includes(q) ||
        String(o.deliveryAddress || "").toLowerCase().includes(q)
      );
    });
  }, [orders, tab, search]);

  const pagination = usePagination(filteredOrders, 6);

  const toggleItems = (orderNumber) => {
    setExpandedItems((prev) => ({
      ...prev,
      [orderNumber]: !prev[orderNumber],
    }));
  };

  const handleStartDelivery = async (orderNumber) => {
    setBusyOrder(orderNumber);
    try {
      await startOrderDelivery(orderNumber);
      toast.success(`Started delivery for #${orderNumber}`);
      loadAll(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to start delivery"));
    } finally {
      setBusyOrder(null);
    }
  };

  const openPayOrDeliverModal = (order, deliverAfter = true) => {
    setPayModal({ order, deliverAfter });
    setPayMode("CASH");
    setPayRef("");
    setPayConfirmed(false);
    setOtpDigits(["", "", "", ""]);
  };

  const handleOtpDigitChange = (idx, val) => {
    const clean = val.replace(/\D/g, "").slice(-1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[idx] = clean;
      return next;
    });
    if (clean && idx < 3) {
      document.getElementById(`del-otp-${idx + 1}`)?.focus();
    }
  };

  const handleOtpDigitKey = (idx, e) => {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      document.getElementById(`del-otp-${idx - 1}`)?.focus();
    }
  };

  const handleConfirmPayOrDeliver = async () => {
    if (!payModal) return;
    const { order, deliverAfter } = payModal;
    const needsCod = Number(order.codAmountToCollect || 0) > 0;
    const needsOtp = deliverAfter && Boolean(order.deliveryOtpRequired);
    const otpValue = otpDigits.join("");

    if (needsOtp && !/^\d{4}$/.test(otpValue)) {
      toast.error("Please enter the complete 4-digit OTP shared by the customer");
      return;
    }

    if (needsCod && !payConfirmed) {
      toast.error(`Please confirm ${payMode} payment collection first`);
      return;
    }

    if (needsCod && payMode === "UPI" && payRef.trim() && payRef.trim().length < 6) {
      toast.error("Enter a valid UPI reference / UTR (at least 6 characters) or leave blank");
      return;
    }

    setBusyOrder(order.orderNumber);
    try {
      if (deliverAfter) {
        await markOrderDelivered(
          order.orderNumber,
          needsCod,
          payMode,
          payRef.trim(),
          needsOtp ? otpValue : "",
        );
        toast.success(
          needsCod
            ? `Payment synced (${payMode}) & Order #${order.orderNumber} delivered!`
            : `OTP verified! Order #${order.orderNumber} marked delivered!`,
        );
      } else {
        await collectCodOrderPayment(order.orderNumber, payMode, payRef.trim());
        toast.success(
          `COD payment (${payMode}) synced with Order & Payment tables!`,
        );
      }
      setPayModal(null);
      loadAll(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to complete action"));
    } finally {
      setBusyOrder(null);
    }
  };

  const handleMarkPickedUp = async (orderNumber) => {
    setBusyOrder(orderNumber);
    try {
      await markReturnOrderPickedUp(orderNumber);
      toast.success(`Return #${orderNumber} marked picked up`);
      loadAll(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update pickup status"));
    } finally {
      setBusyOrder(null);
    }
  };

  const openQcModal = (order, defaultPass = true) => {
    setQcModal(order);
    setQcPassed(defaultPass);
    setQcNotes("");
  };

  const handleSubmitQc = async () => {
    if (!qcModal) return;
    if (!qcPassed && qcNotes.trim().length < 5) {
      toast.error("Please provide a short reason (at least 5 characters) why the item failed quality check");
      return;
    }
    setBusyOrder(qcModal.orderNumber);
    try {
      await submitReturnQualityCheck(
        qcModal.orderNumber,
        qcPassed,
        qcNotes.trim(),
      );
      toast.success(
        qcPassed
          ? `QC Passed! Refund auto-credited to customer wallet.`
          : `QC Failed recorded for #${qcModal.orderNumber}.`,
      );
      setQcModal(null);
      loadAll(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to submit quality check"));
    } finally {
      setBusyOrder(null);
    }
  };

  const activeUpiUrl =
    payModal?.order && Number(payModal.order.codAmountToCollect || 0) > 0
      ? `upi://pay?pa=${encodeURIComponent(STORE_UPI_ID)}&pn=RAJBHOG&am=${Number(
          payModal.order.codAmountToCollect,
        ).toFixed(2)}&cu=INR&tn=${encodeURIComponent(
          `Order ${payModal.order.orderNumber}`,
        )}`
      : "";

  return (
    <div className="rdb-page">
      <div className="rdb-container">
        {/* HERO */}
        <header className="rdb-hero">
          <div>
            <span className="rdb-eyebrow">
              <Sparkles size={11} />
              <span>Delivery Partner Portal</span>
            </span>
            <h1 className="rdb-title">
              Hello, <em>{dashboard?.riderName || "Rider"}</em>
            </h1>
            <p className="rdb-sub">
              Manage deliveries, collect COD via Cash/UPI, share live GPS, and
              complete return quality checks.
            </p>
          </div>

          <div className="rdb-hero-right">
            <button
              type="button"
              className={`rdb-act-btn ${isCheckedIn ? "is-danger" : "is-success"}`}
              style={{ flex: "none", minHeight: 38, borderRadius: 999, padding: "0 15px", fontSize: "0.78rem" }}
              onClick={handleToggleAttendance}
              disabled={attBusy}
            >
              {isCheckedIn ? <LogOut size={14} /> : <LogIn size={14} />}
              <span>
                {attBusy
                  ? "Saving…"
                  : isCheckedIn
                    ? "Check Out"
                    : "Check In"}
              </span>
            </button>
            <button
              type="button"
              className="rdb-btn-ghost"
              onClick={handleUpdateGps}
              disabled={locBusy}
            >
              <Navigation size={14} />
              <span>{locBusy ? "Locating…" : "Share Live GPS"}</span>
            </button>
            <button
              type="button"
              className="rdb-btn-ghost"
              onClick={() => loadAll(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw
                size={14}
                className={refreshing ? "rdb-spin" : ""}
              />
              <span>{refreshing ? "Syncing…" : "Refresh"}</span>
            </button>
          </div>
        </header>

        {loading ? (
          <PageLoader message="Loading your assigned deliveries…" />
        ) : (
          <>
            {/* KPI CARDS */}
            <section className="rdb-kpi-grid" aria-label="Rider summary">
              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-amber">
                    <Clock size={18} />
                  </span>
                </div>
                <strong>{dashboard?.toDeliver || 0}</strong>
                <span>Ready to Deliver</span>
                <small>Packed &amp; waiting</small>
              </div>

              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-sky">
                    <Truck size={18} />
                  </span>
                </div>
                <strong>{dashboard?.outForDelivery || 0}</strong>
                <span>Out for Delivery</span>
                <small>Currently on route</small>
              </div>

              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-violet">
                    <RotateCcw size={18} />
                  </span>
                </div>
                <strong>
                  {(dashboard?.pendingPickups || 0) +
                    (dashboard?.pickedUpForQc || 0)}
                </strong>
                <span>Return Pickups</span>
                <small>
                  {dashboard?.qcPassed || 0} passed · {dashboard?.qcFailed || 0}{" "}
                  failed
                </small>
              </div>

              <Link
                to="/delivery/earnings"
                className="rdb-kpi"
                style={{ textDecoration: "none", color: "inherit" }}
              >
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-green">
                    <Wallet size={18} />
                  </span>
                </div>
                <strong>{fmtINR(dashboard?.earningsThisMonth)}</strong>
                <span>Earned This Month</span>
                <small>
                  {dashboard?.deliveredToday || 0} delivered today · View ledger
                </small>
              </Link>

              <div className="rdb-kpi is-cod">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-gold">
                    <IndianRupee size={18} />
                  </span>
                </div>
                <strong>{fmtINR(dashboard?.codPendingAmount)}</strong>
                <span>COD to Collect</span>
                <small>
                  {fmtINR(dashboard?.codCollectedToday)} collected today
                </small>
              </div>
            </section>

            {/* TABS & SEARCH */}
            <section className="rdb-toolbar">
              <div className="rdb-tabs" role="tablist">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    className={`rdb-tab ${tab === t.key ? "is-active" : ""}`}
                    onClick={() => setTab(t.key)}
                  >
                    <span>{t.label}</span>
                    <span className="rdb-tab-count">{counts[t.key] || 0}</span>
                  </button>
                ))}
              </div>

              <div className="rdb-search">
                <Search size={15} className="rdb-search-ico" />
                <input
                  type="text"
                  placeholder="Search order #, customer, phone, address…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </section>

            {/* TASKS LIST */}
            {filteredOrders.length === 0 ? (
              <div className="rdb-empty">
                <span className="rdb-empty-ico">
                  <Package size={25} />
                </span>
                <h3>No tasks in this queue</h3>
                <p>
                  {orders.length === 0
                    ? "New deliveries and return pickups assigned by the store admin will appear here automatically."
                    : "Try switching tabs or clearing your search."}
                </p>
              </div>
            ) : (
              <>
                <section className="rdb-grid">
                  {pagination.paginatedItems.map((o) => {
                  const status = String(o.orderStatus || "").toUpperCase();
                  const isCodPending = Number(o.codAmountToCollect || 0) > 0;
                  const isPickup = PICKUP_ACTIVE_STATUSES.has(status);
                  const isBusy = busyOrder === o.orderNumber;
                  const isExpanded = Boolean(expandedItems[o.orderNumber]);
                  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    o.deliveryAddress || "",
                  )}`;

                  return (
                    <article
                      key={o.orderNumber}
                      className={`rdb-card ${isPickup ? "is-pickup" : ""}`}
                    >
                      <div className="rdb-card-head">
                        <div>
                          <div className="rdb-order-num">#{o.orderNumber}</div>
                          <div className="rdb-order-time">
                            Assigned {fmtDateTime(o.assignedAt || o.createdAt)}
                          </div>
                        </div>
                        <span className={`rdb-badge tone-${badgeTone(status)}`}>
                          {status.replace(/_/g, " ")}
                        </span>
                      </div>

                      {/* PAYMENT CALLOUT */}
                      <div
                        className={`rdb-pay-strip ${
                          isCodPending
                            ? "is-cod"
                            : o.paymentStatus === "PAID"
                              ? "is-paid"
                              : ""
                        }`}
                      >
                        <span>
                          {isCodPending
                            ? "COD · Payment Pending"
                            : `${o.paymentMethod || "ONLINE"} · ${
                                o.paymentStatus || "—"
                              }`}
                        </span>
                        <strong>{fmtINR(o.finalAmount)}</strong>
                      </div>

                      {/* CUSTOMER & ADDRESS */}
                      <div className="rdb-customer">
                        <div className="rdb-cust-top">
                          <span className="rdb-cust-name">
                            {o.customerName || "Customer"}
                          </span>
                          <div className="rdb-cust-actions">
                            {o.customerPhone && (
                              <a
                                href={`tel:${o.customerPhone}`}
                                className="rdb-icon-action"
                              >
                                <Phone size={12} />
                                <span>Call</span>
                              </a>
                            )}
                            {o.deliveryAddress && (
                              <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="rdb-icon-action"
                              >
                                <ExternalLink size={12} />
                                <span>Map</span>
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="rdb-address">
                          <MapPin
                            size={14}
                            style={{
                              flexShrink: 0,
                              marginTop: 2,
                              color: "#6d1431",
                            }}
                          />
                          <span>
                            {o.deliveryAddress || "No address provided"}
                          </span>
                        </div>
                      </div>

                      {o.returnReason && (
                        <div className="rdb-reason">
                          <strong>Return reason:</strong> {o.returnReason}
                        </div>
                      )}
                      {o.qcNotes && (
                        <div className="rdb-reason">
                          <strong>QC Notes:</strong> {o.qcNotes}
                        </div>
                      )}

                      <div>
                        <button
                          type="button"
                          className="rdb-items-toggle"
                          onClick={() => toggleItems(o.orderNumber)}
                        >
                          <span>
                            {o.items?.length || 0}{" "}
                            {o.items?.length === 1 ? "item" : "items"} in order
                          </span>
                          {isExpanded ? (
                            <ChevronUp size={15} />
                          ) : (
                            <ChevronDown size={15} />
                          )}
                        </button>
                        {isExpanded && Array.isArray(o.items) && (
                          <div
                            className="rdb-items-list"
                            style={{ marginTop: 6 }}
                          >
                            {o.items.map((item) => (
                              <div key={item.id} className="rdb-item-row">
                                <span>
                                  {item.productName} ({item.unit}) ×{" "}
                                  {item.quantity}
                                </span>
                                <strong>{fmtINR(item.totalPrice)}</strong>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* ACTIONS */}
                      <div className="rdb-card-foot">
                        {(status === "PLACED" ||
                          status === "CONFIRMED" ||
                          status === "PACKED") && (
                          <button
                            type="button"
                            className="rdb-act-btn is-primary"
                            disabled={isBusy}
                            onClick={() => handleStartDelivery(o.orderNumber)}
                          >
                            <Truck size={15} />
                            <span>
                              {isBusy ? "Updating…" : "Start Delivery"}
                            </span>
                          </button>
                        )}

                        {status === "OUT_FOR_DELIVERY" && isCodPending && (
                          <button
                            type="button"
                            className="rdb-act-btn is-outline"
                            disabled={isBusy}
                            onClick={() => openPayOrDeliverModal(o, false)}
                          >
                            <IndianRupee size={15} />
                            <span>Collect Payment</span>
                          </button>
                        )}

                        {status === "OUT_FOR_DELIVERY" && (
                          <button
                            type="button"
                            className="rdb-act-btn is-success"
                            disabled={isBusy}
                            onClick={() => openPayOrDeliverModal(o, true)}
                          >
                            <CheckCircle2 size={15} />
                            <span>Mark Delivered</span>
                          </button>
                        )}

                        {status === "PICKUP_SCHEDULED" && (
                          <button
                            type="button"
                            className="rdb-act-btn is-violet"
                            disabled={isBusy}
                            onClick={() => handleMarkPickedUp(o.orderNumber)}
                          >
                            <Package size={15} />
                            <span>
                              {isBusy ? "Updating…" : "Mark Picked Up"}
                            </span>
                          </button>
                        )}

                        {(status === "PICKUP_SCHEDULED" ||
                          status === "RETURN_PICKED_UP") && (
                          <>
                            <button
                              type="button"
                              className="rdb-act-btn is-success"
                              disabled={isBusy}
                              onClick={() => openQcModal(o, true)}
                            >
                              <ClipboardCheck size={15} />
                              <span>QC Pass</span>
                            </button>
                            <button
                              type="button"
                              className="rdb-act-btn is-danger"
                              disabled={isBusy}
                              onClick={() => openQcModal(o, false)}
                            >
                              <XCircle size={15} />
                              <span>QC Fail</span>
                            </button>
                          </>
                        )}

                        {COMPLETED_STATUSES.has(status) && (
                          <div className="rdb-done-note">
                            <CheckCircle2 size={14} />
                            <span>
                              Completed{" "}
                              {fmtDateTime(
                                o.qcCheckedAt || o.deliveredAt || o.createdAt,
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
                </section>
                <Pagination
                  page={pagination.page}
                  pageSize={pagination.pageSize}
                  totalItems={pagination.totalItems}
                  totalPages={pagination.totalPages}
                  onPageChange={pagination.setPage}
                  onPageSizeChange={pagination.setPageSize}
                  label="tasks"
                />
              </>
            )}
          </>
        )}
      </div>

      {/* COD PAYMENT COLLECTION / DELIVERY CONFIRM MODAL */}
      {payModal && (
        <div
          className="rdb-backdrop"
          onClick={() => !busyOrder && setPayModal(null)}
        >
          <div
            className="rdb-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rdb-modal-head">
              <h3>
                {payModal.deliverAfter
                  ? "Confirm Delivery"
                  : "Collect COD Payment"}
              </h3>
              <button
                type="button"
                className="rdb-close-btn"
                onClick={() => setPayModal(null)}
                disabled={Boolean(busyOrder)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="rdb-modal-body">
              <p style={{ fontSize: "0.86rem", color: "#4a3a3f" }}>
                Order <strong>#{payModal.order.orderNumber}</strong> ·{" "}
                <strong>{payModal.order.customerName || "Customer"}</strong>
              </p>

              {/* 4-DIGIT DELIVERY OTP VERIFICATION */}
              {payModal.deliverAfter && payModal.order.deliveryOtpRequired && (
                <div
                  style={{
                    padding: "14px",
                    borderRadius: 14,
                    background: "#faf4eb",
                    border: "1px solid #eadfce",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.74rem",
                      fontWeight: 800,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: "#6d1431",
                    }}
                  >
                    Enter Customer&apos;s 4-Digit Delivery OTP
                  </span>
                  <div style={{ display: "flex", gap: 10 }}>
                    {otpDigits.map((digit, i) => (
                      <input
                        key={i}
                        id={`del-otp-${i}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpDigitChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpDigitKey(i, e)}
                        style={{
                          width: 48,
                          height: 52,
                          textAlign: "center",
                          borderRadius: 12,
                          border: digit
                            ? "1.5px solid #6d1431"
                            : "1px solid #d6c3ac",
                          background: "#ffffff",
                          fontSize: "1.45rem",
                          fontWeight: 800,
                          color: "#1e0d12",
                          outline: "none",
                        }}
                      />
                    ))}
                  </div>
                  <small style={{ fontSize: "0.72rem", color: "#766267", textAlign: "center" }}>
                    Ask the customer for the 4-digit OTP visible on their order
                    tracking page.
                  </small>
                </div>
              )}

              {Number(payModal.order.codAmountToCollect || 0) > 0 && (
                <>
                  <div
                    style={{
                      padding: "10px 14px",
                      borderRadius: 12,
                      background: "#fef5d8",
                      border: "1px solid #fde68a",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.78rem",
                        fontWeight: 800,
                        color: "#92400e",
                      }}
                    >
                      Amount Due
                    </span>
                    <strong
                      style={{
                        fontSize: "1.18rem",
                        fontWeight: 800,
                        color: "#1e0d12",
                      }}
                    >
                      {fmtINR(payModal.order.codAmountToCollect)}
                    </strong>
                  </div>

                  <div className="rdb-qc-choice-row">
                    <button
                      type="button"
                      className={`rdb-qc-choice is-pass ${
                        payMode === "CASH" ? "is-selected" : ""
                      }`}
                      onClick={() => setPayMode("CASH")}
                    >
                      <Banknote size={20} />
                      <span>Cash</span>
                    </button>
                    <button
                      type="button"
                      className={`rdb-qc-choice is-pass ${
                        payMode === "UPI" ? "is-selected" : ""
                      }`}
                      onClick={() => setPayMode("UPI")}
                    >
                      <QrCode size={20} />
                      <span>UPI / QR</span>
                    </button>
                  </div>

                  {payMode === "UPI" && activeUpiUrl && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 8,
                        padding: 12,
                        borderRadius: 14,
                        background: "#fcf8f2",
                        border: "1px solid #eadfce",
                      }}
                    >
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                          activeUpiUrl,
                        )}`}
                        alt="UPI Payment QR Code"
                        width={160}
                        height={160}
                        style={{ borderRadius: 10 }}
                      />
                      <span
                        style={{
                          fontSize: "0.72rem",
                          color: "#766267",
                          fontWeight: 700,
                        }}
                      >
                        Scan to pay {STORE_UPI_ID}
                      </span>
                      <a
                        href={activeUpiUrl}
                        className="rdb-icon-action"
                        style={{ minHeight: 34 }}
                      >
                        Open UPI App
                      </a>
                      <input
                        type="text"
                        placeholder="Optional UPI UTR / Ref ID"
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        style={{
                          width: "100%",
                          height: 38,
                          padding: "0 12px",
                          borderRadius: 10,
                          border: "1px solid #eadfce",
                          background: "#ffffff",
                          fontFamily: "inherit",
                          fontSize: "0.82rem",
                          outline: "none",
                        }}
                      />
                    </div>
                  )}

                  <label className="rdb-check-row">
                    <input
                      type="checkbox"
                      checked={payConfirmed}
                      onChange={(e) => setPayConfirmed(e.target.checked)}
                    />
                    <span>
                      I confirm collecting{" "}
                      <strong>
                        {fmtINR(payModal.order.codAmountToCollect)}
                      </strong>{" "}
                      via <strong>{payMode}</strong> (syncs Order &amp; Payment
                      as PAID).
                    </span>
                  </label>
                </>
              )}
            </div>
            <div className="rdb-modal-foot">
              <button
                type="button"
                className="rdb-act-btn is-outline"
                style={{ flex: "none" }}
                onClick={() => setPayModal(null)}
                disabled={Boolean(busyOrder)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rdb-act-btn is-success"
                style={{ flex: "none" }}
                onClick={handleConfirmPayOrDeliver}
                disabled={Boolean(busyOrder)}
              >
                {busyOrder
                  ? "Syncing…"
                  : payModal.deliverAfter
                    ? "Confirm Delivered"
                    : "Confirm Payment Paid"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RETURN QUALITY CHECK MODAL */}
      {qcModal && (
        <div
          className="rdb-backdrop"
          onClick={() => !busyOrder && setQcModal(null)}
        >
          <div
            className="rdb-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rdb-modal-head">
              <h3>Return Quality Check</h3>
              <button
                type="button"
                className="rdb-close-btn"
                onClick={() => setQcModal(null)}
                disabled={Boolean(busyOrder)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="rdb-modal-body">
              <p style={{ fontSize: "0.84rem", color: "#4a3a3f" }}>
                Inspect order <strong>#{qcModal.orderNumber}</strong>. Passing
                QC automatically refunds the customer&apos;s RAJBHOG wallet.
                Failing QC issues no refund.
              </p>

              <div className="rdb-qc-choice-row">
                <button
                  type="button"
                  className={`rdb-qc-choice is-pass ${
                    qcPassed ? "is-selected" : ""
                  }`}
                  onClick={() => setQcPassed(true)}
                >
                  <CheckCircle2 size={20} />
                  <span>QC Pass &amp; Refund</span>
                </button>
                <button
                  type="button"
                  className={`rdb-qc-choice is-fail ${
                    !qcPassed ? "is-selected" : ""
                  }`}
                  onClick={() => setQcPassed(false)}
                >
                  <XCircle size={20} />
                  <span>QC Fail (No Refund)</span>
                </button>
              </div>

              <textarea
                placeholder={
                  qcPassed
                    ? "Optional inspection note (e.g. sealed pack, undamaged)"
                    : "Required: explain why item failed quality check…"
                }
                value={qcNotes}
                onChange={(e) => setQcNotes(e.target.value)}
              />
            </div>
            <div className="rdb-modal-foot">
              <button
                type="button"
                className="rdb-act-btn is-outline"
                style={{ flex: "none" }}
                onClick={() => setQcModal(null)}
                disabled={Boolean(busyOrder)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`rdb-act-btn ${
                  qcPassed ? "is-success" : "is-danger"
                }`}
                style={{ flex: "none" }}
                onClick={handleSubmitQc}
                disabled={Boolean(busyOrder)}
              >
                {busyOrder
                  ? "Submitting…"
                  : qcPassed
                    ? "Pass & Refund"
                    : "Submit QC Fail"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
