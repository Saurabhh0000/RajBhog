import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Banknote,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  ExternalLink,
  History,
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
  Settings,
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
import { useDebounce } from "../hooks/useDebounce";
import { getErrorMessage } from "../utils/getErrorMessage";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/DeliveryDashboard.css";

const DELIVERY_FILTERS = [
  { key: "all", label: "All Active" },
  { key: "ready", label: "Ready to Start" },
  { key: "onroute", label: "Out for Delivery" },
  { key: "cod", label: "COD Pending" },
];

const PICKUP_FILTERS = [
  { key: "all", label: "All Active" },
  { key: "scheduled", label: "Pickup Scheduled" },
  { key: "qc", label: "Awaiting QC" },
];

const HISTORY_FILTERS = [
  { key: "all", label: "All Completed" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "QC_PASSED", label: "QC Passed" },
  { key: "QC_FAILED", label: "QC Failed" },
  { key: "CANCELLED", label: "Cancelled" },
];

const READY_DELIVERY_STATUSES = new Set(["PLACED", "CONFIRMED", "PACKED"]);

function fmtWorkedShort(mins) {
  const m = Math.max(0, Number(mins || 0));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return `${h}h ${rem}m`;
}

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

export default function DeliveryDashboard({ section = "overview" }) {
  const outlet = useOutletContext() || {};
  const { setRiderProfile, refreshProfile } = outlet;

  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [todayAtt, setTodayAtt] = useState(null);
  const [attBusy, setAttBusy] = useState(false);

  const [subFilter, setSubFilter] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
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
    setSubFilter("all");
    setSearch("");
  }, [section]);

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

  const sectionSets = useMemo(() => {
    const activeDeliveries = [];
    const activePickups = [];
    const completedList = [];
    for (const o of orders) {
      const s = String(o.orderStatus || "").toUpperCase();
      if (DELIVERY_ACTIVE_STATUSES.has(s)) activeDeliveries.push(o);
      else if (PICKUP_ACTIVE_STATUSES.has(s)) activePickups.push(o);
      else if (COMPLETED_STATUSES.has(s)) completedList.push(o);
    }
    return { activeDeliveries, activePickups, completedList };
  }, [orders]);

  const filterCounts = useMemo(() => {
    if (section === "deliveries") {
      const list = sectionSets.activeDeliveries;
      return {
        all: list.length,
        ready: list.filter((o) => READY_DELIVERY_STATUSES.has(String(o.orderStatus || "").toUpperCase())).length,
        onroute: list.filter((o) => String(o.orderStatus || "").toUpperCase() === "OUT_FOR_DELIVERY").length,
        cod: list.filter((o) => Number(o.codAmountToCollect || 0) > 0).length,
      };
    }
    if (section === "pickups") {
      const list = sectionSets.activePickups;
      return {
        all: list.length,
        scheduled: list.filter((o) => {
          const s = String(o.orderStatus || "").toUpperCase();
          return s === "RETURN_APPROVED" || s === "PICKUP_SCHEDULED";
        }).length,
        qc: list.filter((o) => String(o.orderStatus || "").toUpperCase() === "RETURN_PICKED_UP").length,
      };
    }
    const list = sectionSets.completedList;
    return {
      all: list.length,
      DELIVERED: list.filter((o) => String(o.orderStatus || "").toUpperCase() === "DELIVERED").length,
      QC_PASSED: list.filter((o) => String(o.orderStatus || "").toUpperCase() === "QC_PASSED").length,
      QC_FAILED: list.filter((o) => String(o.orderStatus || "").toUpperCase() === "QC_FAILED").length,
      CANCELLED: list.filter((o) => String(o.orderStatus || "").toUpperCase() === "CANCELLED").length,
    };
  }, [section, sectionSets]);

  const filteredOrders = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const source =
      section === "deliveries"
        ? sectionSets.activeDeliveries
        : section === "pickups"
          ? sectionSets.activePickups
          : section === "history"
            ? sectionSets.completedList
            : orders;

    return source.filter((o) => {
      const s = String(o.orderStatus || "").toUpperCase();
      if (section === "deliveries") {
        if (subFilter === "ready" && !READY_DELIVERY_STATUSES.has(s)) return false;
        if (subFilter === "onroute" && s !== "OUT_FOR_DELIVERY") return false;
        if (subFilter === "cod" && Number(o.codAmountToCollect || 0) <= 0) return false;
      } else if (section === "pickups") {
        if (subFilter === "scheduled" && s !== "RETURN_APPROVED" && s !== "PICKUP_SCHEDULED") return false;
        if (subFilter === "qc" && s !== "RETURN_PICKED_UP") return false;
      } else if (section === "history") {
        if (subFilter !== "all" && s !== subFilter) return false;
      }
      if (!q) return true;
      return (
        String(o.orderNumber || "").toLowerCase().includes(q) ||
        String(o.customerName || "").toLowerCase().includes(q) ||
        String(o.customerPhone || "").toLowerCase().includes(q) ||
        String(o.deliveryAddress || "").toLowerCase().includes(q)
      );
    });
  }, [orders, section, sectionSets, subFilter, debouncedSearch]);

  const pagination = usePagination(filteredOrders, 6);

  const activeFilters =
    section === "deliveries"
      ? DELIVERY_FILTERS
      : section === "pickups"
        ? PICKUP_FILTERS
        : HISTORY_FILTERS;

  const heroMeta = {
    overview: {
      eyebrow: "Delivery Partner Portal",
      titleMain: "Hello,",
      titleEm: dashboard?.riderName || "Rider",
      sub: "Live overview of your shift, active deliveries, return pickups, COD balance, and monthly earnings.",
    },
    deliveries: {
      eyebrow: "Active Order Drops",
      titleMain: "My",
      titleEm: "Deliveries",
      sub: "Only active customer deliveries assigned to you — start routes, collect COD via Cash/UPI, and verify 4-digit OTP.",
    },
    pickups: {
      eyebrow: "Returns & Inspection",
      titleMain: "Return",
      titleEm: "Pickups",
      sub: "Only return pickups and quality checks assigned to you — collect items and submit Pass/Fail QC decisions.",
    },
    history: {
      eyebrow: "Archive & Records",
      titleMain: "Completed",
      titleEm: "History",
      sub: "Review all delivered orders, completed return quality checks, and cancelled tasks.",
    },
  }[section] || {
    eyebrow: "Delivery Partner Portal",
    titleMain: "Hello,",
    titleEm: dashboard?.riderName || "Rider",
    sub: "Manage your assigned tasks.",
  };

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

    const prevOrders = orders;
    const prevPayModal = payModal;
    setOrders((prev) =>
      prev.map((o) => {
        if (o.orderNumber !== order.orderNumber) return o;
        if (deliverAfter) {
          return {
            ...o,
            orderStatus: "DELIVERED",
            ...(needsCod
              ? { paymentStatus: "PAID", codAmountToCollect: 0, paymentMethod: payMode }
              : {}),
          };
        }
        return {
          ...o,
          paymentStatus: "PAID",
          codAmountToCollect: 0,
          paymentMethod: payMode,
        };
      }),
    );
    setPayModal(null);
    if (deliverAfter) {
      toast.success(
        needsCod
          ? `Payment synced (${payMode}) & Order #${order.orderNumber} delivered!`
          : `OTP verified! Order #${order.orderNumber} marked delivered!`,
      );
    } else {
      toast.success(
        `COD payment (${payMode}) synced with Order & Payment tables!`,
      );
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
      } else {
        await collectCodOrderPayment(order.orderNumber, payMode, payRef.trim());
      }
      loadAll(true);
    } catch (err) {
      setOrders(prevOrders);
      setPayModal(prevPayModal);
      toast.error(getErrorMessage(err, "Unable to complete action"));
    } finally {
      setBusyOrder(null);
    }
  };

  const handleMarkPickedUp = async (orderNumber) => {
    const prevOrders = orders;
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber
          ? { ...o, orderStatus: "RETURN_PICKED_UP" }
          : o,
      ),
    );
    toast.success(`Return #${orderNumber} marked picked up`);
    setBusyOrder(orderNumber);
    try {
      await markReturnOrderPickedUp(orderNumber);
      loadAll(true);
    } catch (err) {
      setOrders(prevOrders);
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
        {/* SECTION-AWARE HERO */}
        <header className="rdb-hero">
          <div>
            <span className="rdb-eyebrow">
              <Sparkles size={11} />
              <span>{heroMeta.eyebrow}</span>
            </span>
            <h1 className="rdb-title">
              {heroMeta.titleMain} <em>{heroMeta.titleEm}</em>
            </h1>
            <p className="rdb-sub">{heroMeta.sub}</p>
          </div>

          <div className="rdb-hero-right">
            {section === "overview" && (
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
            )}
            {(section === "overview" || section === "deliveries") && (
              <button
                type="button"
                className="rdb-btn-ghost"
                onClick={handleUpdateGps}
                disabled={locBusy}
              >
                <Navigation size={14} />
                <span>{locBusy ? "Locating…" : "Share Live GPS"}</span>
              </button>
            )}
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
        ) : section === "overview" ? (
          <>
            {/* OVERVIEW: FULL EXECUTIVE DASHBOARD */}
            <section className="rdb-kpi-grid" aria-label="Rider summary">
              <Link to="/delivery/deliveries" className="rdb-kpi" style={{ textDecoration: "none", color: "inherit" }}>
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-amber"><Package size={18} /></span>
                </div>
                <strong>{sectionSets.activeDeliveries.length}</strong>
                <span>Active Deliveries</span>
                <small>{dashboard?.toDeliver || 0} ready · {dashboard?.outForDelivery || 0} on route</small>
              </Link>

              <Link to="/delivery/pickups" className="rdb-kpi" style={{ textDecoration: "none", color: "inherit" }}>
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-violet"><RotateCcw size={18} /></span>
                </div>
                <strong>{sectionSets.activePickups.length}</strong>
                <span>Return Pickups</span>
                <small>{dashboard?.pickedUpForQc || 0} awaiting QC</small>
              </Link>

              <Link to="/delivery/history" className="rdb-kpi" style={{ textDecoration: "none", color: "inherit" }}>
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-sky"><CheckCircle2 size={18} /></span>
                </div>
                <strong>{dashboard?.deliveredToday || 0}</strong>
                <span>Delivered Today</span>
                <small>{dashboard?.totalDelivered || 0} total completed</small>
              </Link>

              <Link to="/delivery/earnings" className="rdb-kpi" style={{ textDecoration: "none", color: "inherit" }}>
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-green"><Wallet size={18} /></span>
                </div>
                <strong>{fmtINR(dashboard?.earningsThisMonth)}</strong>
                <span>Earned This Month</span>
                <small>View salary slips &amp; ledger</small>
              </Link>

              <Link to="/delivery/deliveries" className="rdb-kpi is-cod" style={{ textDecoration: "none", color: "inherit" }}>
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-gold"><IndianRupee size={18} /></span>
                </div>
                <strong>{fmtINR(dashboard?.codPendingAmount)}</strong>
                <span>COD to Collect</span>
                <small>{fmtINR(dashboard?.codCollectedToday)} collected today</small>
              </Link>
            </section>

            {/* SHIFT PROGRESS + QUICK PORTAL LINKS */}
            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
                gap: 16,
              }}
            >
              {/* Today's 8-hour shift card */}
              <div className="rdb-card">
                <div className="rdb-card-head">
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="rdb-kpi-ico tone-green"><Clock size={18} /></span>
                    <div>
                      <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "1.35rem", fontWeight: 700, margin: 0 }}>
                        Today&rsquo;s 8-Hour Shift
                      </h2>
                      <p style={{ fontSize: "0.75rem", color: "#766267", margin: 0 }}>
                        {isCheckedIn
                          ? `Checked in at ${fmtDateTime(todayAtt?.checkInAt)}`
                          : todayAtt?.checkOutAt
                            ? `Shift ended · ${fmtWorkedShort(todayAtt.workedMinutes)} logged`
                            : "Tap Check In to start your 8-hour shift"}
                      </p>
                    </div>
                  </div>
                  <span className={`rdb-badge tone-${isCheckedIn ? "green" : todayAtt?.checkOutAt ? "sky" : "amber"}`}>
                    {isCheckedIn ? "On Shift" : todayAtt?.checkOutAt ? "Completed" : "Not Started"}
                  </span>
                </div>

                {(() => {
                  const worked = Number(todayAtt?.workedMinutes || 0);
                  const pct = Math.min(100, Math.round((worked / 480) * 100));
                  return (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", fontWeight: 700, color: "#4a3a3f" }}>
                        <span>Worked: {fmtWorkedShort(worked)} / 8h 0m</span>
                        <span>{pct}%</span>
                      </div>
                      <div style={{ height: 10, borderRadius: 999, background: "#f2e8da", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: "100%",
                            borderRadius: 999,
                            background: pct >= 93 ? "linear-gradient(90deg, #16a34a, #22c55e)" : pct >= 50 ? "linear-gradient(90deg, #d97706, #f59e0b)" : "linear-gradient(90deg, #6d1431, #a81d4a)",
                          }}
                        />
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, fontSize: "0.72rem", color: "#766267", fontWeight: 600 }}>
                        <span>Full Day: ≥ 7h 30m</span>
                        <span>Half Day: 4h – 7h 29m</span>
                        <span>Absent: &lt; 4h</span>
                      </div>
                    </>
                  );
                })()}

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 4 }}>
                  <button
                    type="button"
                    className={`rdb-act-btn ${isCheckedIn ? "is-danger" : "is-success"}`}
                    onClick={handleToggleAttendance}
                    disabled={attBusy}
                    style={{ minHeight: 38 }}
                  >
                    {isCheckedIn ? <LogOut size={14} /> : <LogIn size={14} />}
                    <span>{attBusy ? "Saving…" : isCheckedIn ? "Check Out Now" : "Check In Now"}</span>
                  </button>
                  <Link to="/delivery/attendance" className="rdb-icon-action" style={{ minHeight: 38, padding: "0 14px" }}>
                    <CalendarCheck size={14} />
                    <span>Attendance Log</span>
                  </Link>
                </div>
              </div>

              {/* Quick Portal Navigation */}
              <div className="rdb-card">
                <div className="rdb-card-head">
                  <div>
                    <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "1.35rem", fontWeight: 700, margin: 0 }}>
                      Quick Navigation
                    </h2>
                    <p style={{ fontSize: "0.75rem", color: "#766267", margin: 0 }}>
                      Jump directly to each dedicated section
                    </p>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(132px, 1fr))", gap: 10 }}>
                  {[
                    { to: "/delivery/deliveries", label: "Deliveries", sub: `${sectionSets.activeDeliveries.length} active`, Icon: Truck, tone: "sky" },
                    { to: "/delivery/pickups", label: "Return Pickups", sub: `${sectionSets.activePickups.length} active`, Icon: RotateCcw, tone: "violet" },
                    { to: "/delivery/history", label: "History", sub: `${sectionSets.completedList.length} done`, Icon: History, tone: "amber" },
                    { to: "/delivery/attendance", label: "Attendance", sub: "8h shift log", Icon: CalendarCheck, tone: "green" },
                    { to: "/delivery/earnings", label: "Earnings & Slips", sub: "PDF slips", Icon: Wallet, tone: "gold" },
                    { to: "/delivery/settings", label: "Settings", sub: "Bank, UPI, DL", Icon: Settings, tone: "amber" },
                  ].map((item) => {
                    const NavIcon = item.Icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        style={{
                          textDecoration: "none",
                          padding: "11px 12px",
                          borderRadius: 12,
                          background: "#fcf8f2",
                          border: "1px solid #eadfce",
                          display: "flex",
                          alignItems: "center",
                          gap: 9,
                          color: "#1e0d12",
                        }}
                      >
                        <span className={`rdb-kpi-ico tone-${item.tone}`} style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0 }}>
                          <NavIcon size={16} />
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: "0.82rem", fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {item.label}
                          </div>
                          <div style={{ fontSize: "0.7rem", color: "#766267", fontWeight: 600 }}>
                            {item.sub}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* ACTION QUEUE PREVIEW (Top 3 Deliveries + Top 3 Pickups) */}
            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                gap: 16,
              }}
            >
              {/* Active Deliveries Preview */}
              <div className="rdb-card">
                <div className="rdb-card-head">
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <span className="rdb-kpi-ico tone-sky"><Truck size={17} /></span>
                    <div>
                      <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "1.3rem", fontWeight: 700, margin: 0 }}>
                        Active Deliveries
                      </h2>
                      <p style={{ fontSize: "0.74rem", color: "#766267", margin: 0 }}>
                        Next orders waiting to be delivered
                      </p>
                    </div>
                  </div>
                  <Link to="/delivery/deliveries" className="rdb-icon-action" style={{ minHeight: 32, padding: "0 12px" }}>
                    <span>View All</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>

                {sectionSets.activeDeliveries.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "0.83rem", color: "#766267", padding: "12px 4px" }}>
                    All caught up! No active deliveries right now.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                    {sectionSets.activeDeliveries.slice(0, 3).map((o) => {
                      const s = String(o.orderStatus || "").toUpperCase();
                      const isCodPending = Number(o.codAmountToCollect || 0) > 0;
                      return (
                        <div
                          key={o.orderNumber}
                          style={{
                            padding: "11px 13px",
                            borderRadius: 12,
                            background: "#fcf8f2",
                            border: "1px solid #efe4d5",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 10,
                            flexWrap: "wrap",
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                              <strong style={{ fontSize: "0.86rem" }}>#{o.orderNumber}</strong>
                              <span className={`rdb-badge tone-${badgeTone(s)}`}>{s.replace(/_/g, " ")}</span>
                            </div>
                            <p style={{ margin: "2px 0 0", fontSize: "0.75rem", color: "#6b585d" }}>
                              {o.customerName} · {isCodPending ? `COD ${fmtINR(o.finalAmount)}` : fmtINR(o.finalAmount)}
                            </p>
                          </div>
                          {READY_DELIVERY_STATUSES.has(s) ? (
                            <button
                              type="button"
                              className="rdb-act-btn is-primary"
                              style={{ flex: "none", minHeight: 32, padding: "0 12px", fontSize: "0.74rem" }}
                              disabled={busyOrder === o.orderNumber}
                              onClick={() => handleStartDelivery(o.orderNumber)}
                            >
                              Start
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="rdb-act-btn is-success"
                              style={{ flex: "none", minHeight: 32, padding: "0 12px", fontSize: "0.74rem" }}
                              disabled={busyOrder === o.orderNumber}
                              onClick={() => openPayOrDeliverModal(o, true)}
                            >
                              Deliver
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Active Return Pickups Preview */}
              <div className="rdb-card">
                <div className="rdb-card-head">
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <span className="rdb-kpi-ico tone-violet"><RotateCcw size={17} /></span>
                    <div>
                      <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "1.3rem", fontWeight: 700, margin: 0 }}>
                        Pending Return Pickups
                      </h2>
                      <p style={{ fontSize: "0.74rem", color: "#766267", margin: 0 }}>
                        Pickups awaiting collection or QC check
                      </p>
                    </div>
                  </div>
                  <Link to="/delivery/pickups" className="rdb-icon-action" style={{ minHeight: 32, padding: "0 12px" }}>
                    <span>View All</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>

                {sectionSets.activePickups.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "0.83rem", color: "#766267", padding: "12px 4px" }}>
                    No pending return pickups or quality checks right now.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                    {sectionSets.activePickups.slice(0, 3).map((o) => {
                      const s = String(o.orderStatus || "").toUpperCase();
                      return (
                        <div
                          key={o.orderNumber}
                          style={{
                            padding: "11px 13px",
                            borderRadius: 12,
                            background: "#fcf8f2",
                            border: "1px solid #efe4d5",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 10,
                            flexWrap: "wrap",
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                              <strong style={{ fontSize: "0.86rem" }}>#{o.orderNumber}</strong>
                              <span className={`rdb-badge tone-${badgeTone(s)}`}>{s.replace(/_/g, " ")}</span>
                            </div>
                            <p style={{ margin: "2px 0 0", fontSize: "0.75rem", color: "#6b585d" }}>
                              {o.customerName} · {o.returnReason || "Return inspection"}
                            </p>
                          </div>
                          {s === "PICKUP_SCHEDULED" ? (
                            <button
                              type="button"
                              className="rdb-act-btn is-violet"
                              style={{ flex: "none", minHeight: 32, padding: "0 12px", fontSize: "0.74rem" }}
                              disabled={busyOrder === o.orderNumber}
                              onClick={() => handleMarkPickedUp(o.orderNumber)}
                            >
                              Picked Up
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="rdb-act-btn is-success"
                              style={{ flex: "none", minHeight: 32, padding: "0 12px", fontSize: "0.74rem" }}
                              disabled={busyOrder === o.orderNumber}
                              onClick={() => openQcModal(o, true)}
                            >
                              QC Check
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </>
        ) : (
          <>
            {/* DEDICATED SECTION KPIs (Strictly related data only!) */}
            {section === "deliveries" && (
              <section className="rdb-kpi-grid" aria-label="Deliveries summary">
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-amber"><Package size={18} /></span></div>
                  <strong>{filterCounts.ready || 0}</strong>
                  <span>Ready to Start</span>
                  <small>Assigned at store</small>
                </div>
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-sky"><Truck size={18} /></span></div>
                  <strong>{filterCounts.onroute || 0}</strong>
                  <span>Out for Delivery</span>
                  <small>Currently on route</small>
                </div>
                <div className="rdb-kpi is-cod">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-gold"><IndianRupee size={18} /></span></div>
                  <strong>{fmtINR(dashboard?.codPendingAmount)}</strong>
                  <span>COD to Collect</span>
                  <small>{filterCounts.cod || 0} pending order(s)</small>
                </div>
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-green"><CheckCircle2 size={18} /></span></div>
                  <strong>{fmtINR(dashboard?.codCollectedToday)}</strong>
                  <span>COD Collected Today</span>
                  <small>{dashboard?.deliveredToday || 0} delivered today</small>
                </div>
              </section>
            )}

            {section === "pickups" && (
              <section className="rdb-kpi-grid" aria-label="Return pickups summary">
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-violet"><RotateCcw size={18} /></span></div>
                  <strong>{filterCounts.scheduled || 0}</strong>
                  <span>Pickup Scheduled</span>
                  <small>Ready to collect from customer</small>
                </div>
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-amber"><ClipboardCheck size={18} /></span></div>
                  <strong>{filterCounts.qc || 0}</strong>
                  <span>Awaiting Quality Check</span>
                  <small>Submit Pass / Fail QC</small>
                </div>
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-green"><CheckCircle2 size={18} /></span></div>
                  <strong>{dashboard?.qcPassed || 0}</strong>
                  <span>QC Passed</span>
                  <small>Approved for wallet refund</small>
                </div>
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-gold"><XCircle size={18} /></span></div>
                  <strong>{dashboard?.qcFailed || 0}</strong>
                  <span>QC Failed</span>
                  <small>Rejected after inspection</small>
                </div>
              </section>
            )}

            {section === "history" && (
              <section className="rdb-kpi-grid" aria-label="History summary">
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-green"><CheckCircle2 size={18} /></span></div>
                  <strong>{filterCounts.DELIVERED || 0}</strong>
                  <span>Total Delivered</span>
                  <small>{dashboard?.deliveredToday || 0} today</small>
                </div>
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-sky"><ClipboardCheck size={18} /></span></div>
                  <strong>{filterCounts.QC_PASSED || 0}</strong>
                  <span>QC Passed Returns</span>
                  <small>Refund credited</small>
                </div>
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-amber"><XCircle size={18} /></span></div>
                  <strong>{filterCounts.QC_FAILED || 0}</strong>
                  <span>QC Failed Returns</span>
                  <small>No refund issued</small>
                </div>
                <div className="rdb-kpi">
                  <div className="rdb-kpi-top"><span className="rdb-kpi-ico tone-violet"><History size={18} /></span></div>
                  <strong>{filterCounts.CANCELLED || 0}</strong>
                  <span>Cancelled</span>
                  <small>Closed tasks</small>
                </div>
              </section>
            )}

            {/* SECTION-ONLY FILTER PILLS & SEARCH */}
            <section className="rdb-toolbar">
              <div className="rdb-tabs" role="tablist">
                {activeFilters.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={subFilter === t.key}
                    className={`rdb-tab ${subFilter === t.key ? "is-active" : ""}`}
                    onClick={() => {
                      setSubFilter(t.key);
                      pagination.setPage(1);
                    }}
                  >
                    <span>{t.label}</span>
                    <span className="rdb-tab-count">{filterCounts[t.key] || 0}</span>
                  </button>
                ))}
              </div>

              <div className="rdb-search">
                <Search size={15} className="rdb-search-ico" />
                <input
                  type="text"
                  placeholder={
                    section === "pickups"
                      ? "Search return order #, customer, reason…"
                      : "Search order #, customer, phone, address…"
                  }
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    pagination.setPage(1);
                  }}
                />
              </div>
            </section>

            {/* TASKS LIST */}
            {filteredOrders.length === 0 ? (
              <div className="rdb-empty">
                <span className="rdb-empty-ico">
                  {section === "pickups" ? <RotateCcw size={25} /> : section === "history" ? <History size={25} /> : <Package size={25} />}
                </span>
                <h3>
                  {search.trim() || subFilter !== "all"
                    ? "No tasks match your filter"
                    : section === "pickups"
                      ? "No return pickups in this queue"
                      : section === "history"
                        ? "No completed tasks yet"
                        : "No active deliveries in this queue"}
                </h3>
                <p>
                  {search.trim() || subFilter !== "all"
                    ? "Try clearing your search or switching back to All tasks."
                    : section === "pickups"
                      ? "Return pickups and quality check tasks assigned by the admin will appear here."
                      : section === "history"
                        ? "Orders you deliver and returns you inspect will be archived here."
                        : "New customer deliveries assigned by the store admin will appear here automatically."}
                </p>
                {(search.trim() || subFilter !== "all") && (
                  <button
                    type="button"
                    className="rdb-btn rdb-btn-outline"
                    style={{ marginTop: 12 }}
                    onClick={() => {
                      setSearch("");
                      setSubFilter("all");
                    }}
                  >
                    Reset Filters
                  </button>
                )}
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
