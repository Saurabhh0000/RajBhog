import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { adminRoute } from "../routes/adminPath";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Box,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Globe,
  IndianRupee,
  Mail,
  MailOpen,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { fetchAdminDashboard } from "../api/admin/adminDashboardApi";
import { fetchVisitorLeads } from "../api/admin/adminCampaignApi";
import { fetchAllOrders } from "../api/admin/adminOrderApi";
import { fetchAllPayments } from "../api/admin/adminPaymentApi";
import {
  DonutChart,
  GroupedBarChart,
  MethodBreakdown,
} from "../components/AdminAnalyticsCharts";
import PageLoader from "../components/PageLoader";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/AdminDashboard.css";

const PERIODS = [
  { key: "today", label: "Today" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "year", label: "Yearly" },
];

const PAYMENT_SERIES = [
  { key: "received", label: "Received", color: "#15803d" },
  { key: "pending", label: "Pending", color: "#d97706" },
  { key: "refunded", label: "Refunded", color: "#be123c" },
  { key: "failed", label: "Failed", color: "#64748b" },
];

const ORDER_SERIES = [
  { key: "delivered", label: "Delivered", color: "#15803d" },
  { key: "inProgress", label: "In Progress", color: "#6d1431" },
  { key: "cancelled", label: "Cancelled", color: "#be123c" },
  { key: "returns", label: "Returns & QC", color: "#7c3aed" },
];

const VISITOR_SERIES = [
  { key: "visits", label: "Website Visits", color: "#6d1431" },
  { key: "leads", label: "Email Leads", color: "#15803d" },
];

const METHOD_META = [
  { key: "UPI", label: "UPI", color: "#6d1431" },
  { key: "CARD", label: "Card", color: "#4338ca" },
  { key: "COD", label: "Cash on Delivery", color: "#b87b0e" },
  { key: "NET_BANKING", label: "Net Banking", color: "#0f766e" },
  { key: "WALLET", label: "Wallet", color: "#15803d" },
];

const IN_PROGRESS_STATUSES = new Set([
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "OUT_FOR_DELIVERY",
]);

const RETURN_STATUSES = new Set([
  "RETURN_REQUESTED",
  "RETURN_APPROVED",
  "RETURN_REJECTED",
  "PICKUP_SCHEDULED",
  "RETURN_PICKED_UP",
  "QC_PASSED",
  "QC_FAILED",
]);

const PRIMARY_CARDS = [
  {
    key: "totalOrders",
    Icon: Box,
    label: "Total Orders",
    tag: "All time",
    desc: "Orders placed overall",
    tone: "maroon",
    to: adminRoute("orders"),
  },
  {
    key: "pendingOrders",
    Icon: Clock,
    label: "Pending Orders",
    tag: "Queue",
    desc: "Awaiting fulfilment",
    tone: "amber",
    to: adminRoute("orders"),
    alertIfPositive: true,
  },
  {
    key: "deliveredOrders",
    Icon: Truck,
    label: "Delivered Orders",
    tag: "Done",
    desc: "Successfully delivered",
    tone: "green",
    to: adminRoute("orders"),
  },
  {
    key: "totalProducts",
    Icon: Store,
    label: "Products",
    tag: "Catalog",
    desc: "Active product listings",
    tone: "indigo",
    to: adminRoute("products"),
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
    to: adminRoute("products"),
    alertIfPositive: true,
  },
  {
    key: "openContacts",
    Icon: MailOpen,
    label: "Open Contacts",
    desc: "Unresolved tickets",
    tone: "amber",
    to: adminRoute("contacts"),
    alertIfPositive: true,
  },
  {
    key: "pendingReviews",
    Icon: Star,
    label: "Pending Reviews",
    desc: "To moderate",
    tone: "pink",
    to: adminRoute("reviews"),
    alertIfPositive: true,
  },
];

/* Parse backend LocalDateTime strings safely as UTC when no timezone offset is present */
function parseServerDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const str = String(value).trim();
  if (!str) return null;
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(str);
  const normalized = str.includes("T") ? str : str.replace(" ", "T");
  const date = new Date(hasZone ? normalized : `${normalized}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatNum(val) {
  return val == null ? "—" : Number(val).toLocaleString("en-IN");
}

function formatINR(val, maxFraction = 0) {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFraction,
  })}`;
}

function formatCompactINR(val) {
  const num = Number(val || 0);
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  return `₹${Math.round(num)}`;
}

function formatCompactCount(val) {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "0";
  if (Number.isInteger(num)) return String(num);
  return num.toFixed(0);
}

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function buildPeriodMeta(periodKey, now = new Date()) {
  const todayStart = startOfDay(now);

  if (periodKey === "today") {
    const start = todayStart;
    const end = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    // 8 crisp 3-hour slots so labels read effortlessly on both desktop and mobile
    const slotLabels = [
      "12a",
      "3a",
      "6a",
      "9a",
      "12p",
      "3p",
      "6p",
      "9p",
    ];
    const slotRanges = [
      "12:00 AM – 2:59 AM",
      "3:00 AM – 5:59 AM",
      "6:00 AM – 8:59 AM",
      "9:00 AM – 11:59 AM",
      "12:00 PM – 2:59 PM",
      "3:00 PM – 5:59 PM",
      "6:00 PM – 8:59 PM",
      "9:00 PM – 11:59 PM",
    ];
    const buckets = slotLabels.map((label, i) => ({
      key: `h-${i}`,
      label,
      fullLabel: `Today · ${slotRanges[i]}`,
    }));
    const getBucketIndex = (dt) => {
      if (dt < start || dt >= end) return -1;
      return Math.min(7, Math.floor(dt.getHours() / 3));
    };
    const rangeLabel = `Today · ${todayStart.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })}`;
    return { buckets, getBucketIndex, rangeLabel, start, end };
  }

  if (periodKey === "week") {
    // Rolling 7 days ending today (always shows full current week activity)
    const start = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
    const end = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    const buckets = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
      return {
        key: `w-${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
        label: d.toLocaleDateString("en-IN", { weekday: "short" }),
        fullLabel: d.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
        }),
      };
    });
    const getBucketIndex = (dt) => {
      if (dt < start || dt >= end) return -1;
      const diffDays = Math.floor(
        (startOfDay(dt).getTime() - start.getTime()) / (24 * 60 * 60 * 1000)
      );
      return diffDays >= 0 && diffDays < 7 ? diffDays : -1;
    };
    const rangeLabel = `${start.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    })} – ${todayStart.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })}`;
    return { buckets, getBucketIndex, rangeLabel, start, end };
  }

  if (periodKey === "month") {
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 1);
    const monthShort = start.toLocaleDateString("en-IN", { month: "short" });
    const buckets = Array.from({ length: daysInMonth }, (_, i) => ({
      key: `m-${i + 1}`,
      label: String(i + 1),
      fullLabel: `${i + 1} ${monthShort} ${year}`,
    }));
    const getBucketIndex = (dt) => {
      if (dt < start || dt >= end) return -1;
      return dt.getDate() - 1;
    };
    const rangeLabel = start.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
    return { buckets, getBucketIndex, rangeLabel, start, end };
  }

  // Yearly: Jan–Dec of current year
  const year = now.getFullYear();
  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);
  const buckets = Array.from({ length: 12 }, (_, m) => {
    const d = new Date(year, m, 1);
    return {
      key: `y-${m}`,
      label: d.toLocaleDateString("en-IN", { month: "short" }),
      fullLabel: d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
    };
  });
  const getBucketIndex = (dt) => {
    if (dt < start || dt >= end) return -1;
    return dt.getMonth();
  };
  return { buckets, getBucketIndex, rangeLabel: `Year ${year}`, start, end };
}

function getOrderAmount(order) {
  const finalAmt = Number(order?.finalAmount);
  if (Number.isFinite(finalAmt) && finalAmt >= 0) return finalAmt;
  return Number(order?.totalAmount || 0);
}

function getPaymentRefundAmount(payment) {
  const ref = Number(payment?.refundAmount || 0);
  if (ref > 0) return ref;
  return Number(payment?.amount || 0);
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [visitorSummary, setVisitorSummary] = useState({
    totalVisits: 0,
    subscribedLeadsCount: 0,
    leads: [],
    recentVisits: [],
  });
  const [analyticsPartialError, setAnalyticsPartialError] = useState(false);
  const [period, setPeriod] = useState("month");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchDashboardBundle = useCallback(async () => {
    const [statsRes, ordersRes, paymentsRes, visitorsRes] = await Promise.allSettled([
      fetchAdminDashboard(),
      fetchAllOrders(),
      fetchAllPayments(),
      fetchVisitorLeads(),
    ]);

    if (statsRes.status !== "fulfilled") {
      throw statsRes.reason || new Error("Dashboard summary unavailable");
    }

    const ordersOk = ordersRes.status === "fulfilled";
    const paymentsOk = paymentsRes.status === "fulfilled";
    const visitorsOk = visitorsRes.status === "fulfilled";
    const vData = visitorsOk ? visitorsRes.value?.data : null;

    return {
      statsData: statsRes.value?.data || null,
      ordersData:
        ordersOk && Array.isArray(ordersRes.value?.data)
          ? ordersRes.value.data
          : [],
      paymentsData:
        paymentsOk && Array.isArray(paymentsRes.value?.data)
          ? paymentsRes.value.data
          : [],
      visitorData: vData
        ? {
            totalVisits: Number(vData.totalVisits || 0),
            subscribedLeadsCount: Number(vData.subscribedLeadsCount || 0),
            leads: Array.isArray(vData.leads) ? vData.leads : [],
            recentVisits: Array.isArray(vData.recentVisits) ? vData.recentVisits : [],
          }
        : { totalVisits: 0, subscribedLeadsCount: 0, leads: [], recentVisits: [] },
      partialError: !ordersOk || !paymentsOk,
    };
  }, []);

  const loadData = useCallback(
    (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(false);

      fetchDashboardBundle()
        .then(({ statsData, ordersData, paymentsData, visitorData, partialError }) => {
          setStats(statsData);
          setOrders(ordersData);
          setPayments(paymentsData);
          setVisitorSummary(visitorData);
          setAnalyticsPartialError(partialError);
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
    },
    [fetchDashboardBundle]
  );

  useEffect(() => {
    let active = true;
    fetchDashboardBundle()
      .then(({ statsData, ordersData, paymentsData, visitorData, partialError }) => {
        if (!active) return;
        setStats(statsData);
        setOrders(ordersData);
        setPayments(paymentsData);
        setVisitorSummary(visitorData);
        setAnalyticsPartialError(partialError);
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
  }, [fetchDashboardBundle]);

  // Silent real-time refresh when any order, payment, return, review, contact or rider changes
  useLiveUpdates(null, () => {
    fetchDashboardBundle()
      .then(({ statsData, ordersData, paymentsData, visitorData, partialError }) => {
        setStats(statsData);
        setOrders(ordersData);
        setPayments(paymentsData);
        setVisitorSummary(visitorData);
        setAnalyticsPartialError(partialError);
        setLastUpdated(new Date());
      })
      .catch(() => {});
  });

  /* ══ REAL-TIME PERIOD ANALYTICS (Today / Week / Month / Year) ══ */
  const analytics = useMemo(() => {
    const meta = buildPeriodMeta(period, lastUpdated || new Date());

    const paymentBuckets = meta.buckets.map((b) => ({
      ...b,
      values: { received: 0, pending: 0, refunded: 0, failed: 0 },
    }));

    const orderBuckets = meta.buckets.map((b) => ({
      ...b,
      values: { delivered: 0, inProgress: 0, cancelled: 0, returns: 0 },
    }));

    const visitorBuckets = meta.buckets.map((b) => ({
      ...b,
      values: { visits: 0, leads: 0 },
    }));

    // Payment accumulators
    let receivedAmt = 0;
    let receivedCount = 0;
    let pendingAmt = 0;
    let pendingCount = 0;
    let refundedAmt = 0;
    let refundedCount = 0;
    let refundedOriginalAmt = 0;
    let failedAmt = 0;
    let failedCount = 0;

    const methodMap = new Map(
      METHOD_META.map((m) => [m.key, { ...m, amount: 0, count: 0 }])
    );

    for (const p of payments) {
      const dt = parseServerDate(p?.createdAt);
      if (!dt) continue;
      const idx = meta.getBucketIndex(dt);
      if (idx === -1) continue;

      const amt = Number(p?.amount || 0);
      const status = String(p?.paymentStatus || "").toUpperCase();
      const methodKey = String(p?.paymentMethod || "").toUpperCase();

      if (status === "PAID") {
        receivedAmt += amt;
        receivedCount += 1;
        paymentBuckets[idx].values.received += amt;
      } else if (status === "PENDING") {
        pendingAmt += amt;
        pendingCount += 1;
        paymentBuckets[idx].values.pending += amt;
      } else if (status === "REFUNDED") {
        const refAmt = getPaymentRefundAmount(p);
        refundedAmt += refAmt;
        refundedOriginalAmt += amt;
        refundedCount += 1;
        paymentBuckets[idx].values.refunded += refAmt;
      } else if (status === "FAILED") {
        failedAmt += amt;
        failedCount += 1;
        paymentBuckets[idx].values.failed += amt;
      }

      if (methodMap.has(methodKey)) {
        const entry = methodMap.get(methodKey);
        entry.amount += amt;
        entry.count += 1;
      }
    }

    const totalMethodAmt = Array.from(methodMap.values()).reduce(
      (sum, item) => sum + item.amount,
      0
    );
    const methodBreakdown = Array.from(methodMap.values())
      .map((item) => ({
        ...item,
        share:
          totalMethodAmt > 0 ? Math.round((item.amount / totalMethodAmt) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount || b.count - a.count);

    // Order accumulators
    let periodOrdersCount = 0;
    let periodDelivered = 0;
    let periodInProgress = 0;
    let periodCancelled = 0;
    let periodReturns = 0;
    let validOrderRevenue = 0;
    let validOrderCount = 0;

    let retRequested = 0;
    let retActivePickup = 0;
    let qcPassed = 0;
    let qcFailedOrRejected = 0;

    for (const o of orders) {
      const dt = parseServerDate(o?.createdAt);
      if (!dt) continue;
      const idx = meta.getBucketIndex(dt);
      if (idx === -1) continue;

      periodOrdersCount += 1;
      const status = String(o?.orderStatus || "").toUpperCase();
      const orderAmt = getOrderAmount(o);

      if (status !== "CANCELLED") {
        validOrderRevenue += orderAmt;
        validOrderCount += 1;
      }

      if (status === "DELIVERED") {
        periodDelivered += 1;
        orderBuckets[idx].values.delivered += 1;
      } else if (IN_PROGRESS_STATUSES.has(status)) {
        periodInProgress += 1;
        orderBuckets[idx].values.inProgress += 1;
      } else if (status === "CANCELLED") {
        periodCancelled += 1;
        orderBuckets[idx].values.cancelled += 1;
      } else if (RETURN_STATUSES.has(status)) {
        periodReturns += 1;
        orderBuckets[idx].values.returns += 1;
      }

      if (status === "RETURN_REQUESTED") retRequested += 1;
      else if (
        status === "RETURN_APPROVED" ||
        status === "PICKUP_SCHEDULED" ||
        status === "RETURN_PICKED_UP"
      ) {
        retActivePickup += 1;
      } else if (status === "QC_PASSED") qcPassed += 1;
      else if (status === "QC_FAILED" || status === "RETURN_REJECTED") {
        qcFailedOrRejected += 1;
      }
    }

    const grossCollected = receivedAmt + refundedOriginalAmt;
    const netRevenue = Math.max(0, grossCollected - refundedAmt);
    const avgOrderValue = validOrderCount > 0 ? validOrderRevenue / validOrderCount : 0;

    return {
      rangeLabel: meta.rangeLabel,
      paymentBuckets,
      orderBuckets,
      paymentSummary: {
        receivedAmt,
        receivedCount,
        pendingAmt,
        pendingCount,
        refundedAmt,
        refundedCount,
        failedAmt,
        failedCount,
        grossCollected,
        netRevenue,
        totalTxns: receivedCount + pendingCount + refundedCount + failedCount,
      },
      orderSummary: {
        total: periodOrdersCount,
        delivered: periodDelivered,
        inProgress: periodInProgress,
        cancelled: periodCancelled,
        returns: periodReturns,
        avgOrderValue,
        retRequested,
        retActivePickup,
        qcPassed,
        qcFailedOrRejected,
      },
      methodBreakdown,
      paymentDonut: [
        {
          key: "paid",
          label: "Received (Paid)",
          value: receivedAmt,
          color: "#15803d",
          sub: `${receivedCount} ${receivedCount === 1 ? "txn" : "txns"}`,
        },
        {
          key: "pending",
          label: "Pending",
          value: pendingAmt,
          color: "#d97706",
          sub: `${pendingCount} ${pendingCount === 1 ? "txn" : "txns"}`,
        },
        {
          key: "refunded",
          label: "Refunded",
          value: refundedAmt,
          color: "#be123c",
          sub: `${refundedCount} ${refundedCount === 1 ? "txn" : "txns"}`,
        },
        {
          key: "failed",
          label: "Failed",
          value: failedAmt,
          color: "#64748b",
          sub: `${failedCount} ${failedCount === 1 ? "txn" : "txns"}`,
        },
      ],
      orderDonut: [
        {
          key: "delivered",
          label: "Delivered",
          value: periodDelivered,
          color: "#15803d",
          sub: "Completed orders",
        },
        {
          key: "inProgress",
          label: "In Progress",
          value: periodInProgress,
          color: "#6d1431",
          sub: "Placed to out for delivery",
        },
        {
          key: "cancelled",
          label: "Cancelled",
          value: periodCancelled,
          color: "#be123c",
          sub: "User or 24h auto-cancel",
        },
        {
          key: "returns",
          label: "Returns & QC",
          value: periodReturns,
          color: "#7c3aed",
          sub: "Pickup & quality checks",
        },
      ],
      ...(() => {
        let periodVisits = 0;
        let periodLeads = 0;
        let mobileVisits = 0;
        let desktopVisits = 0;

        for (const v of visitorSummary.recentVisits || []) {
          const dt = parseServerDate(v?.visitedAt);
          if (!dt) continue;
          const idx = meta.getBucketIndex(dt);
          if (idx === -1) continue;
          periodVisits += 1;
          visitorBuckets[idx].values.visits += 1;
          if (String(v?.deviceType || "").toUpperCase() === "MOBILE") {
            mobileVisits += 1;
          } else {
            desktopVisits += 1;
          }
        }

        for (const l of visitorSummary.leads || []) {
          const dt = parseServerDate(l?.createdAt);
          if (!dt) continue;
          const idx = meta.getBucketIndex(dt);
          if (idx === -1) continue;
          periodLeads += 1;
          visitorBuckets[idx].values.leads += 1;
        }

        return {
          visitorBuckets,
          visitorPeriod: { visits: periodVisits, leads: periodLeads },
          visitorDeviceDonut: [
            {
              key: "mobile",
              label: "Mobile",
              value: mobileVisits,
              color: "#6d1431",
              sub: "Smartphone & tablet",
            },
            {
              key: "desktop",
              label: "Desktop",
              value: desktopVisits,
              color: "#b87b0e",
              sub: "Laptop & desktop",
            },
          ],
        };
      })(),
    };
  }, [orders, payments, visitorSummary, period, lastUpdated]);

  /* Derived all-time KPI values */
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
    { count: pendingOrders, label: "pending orders", to: adminRoute("orders"), tone: "amber" },
    { count: outOfStock, label: "out-of-stock variants", to: adminRoute("products"), tone: "rose" },
    { count: openContacts, label: "open tickets", to: adminRoute("contacts"), tone: "maroon" },
    { count: pendingReviews, label: "pending reviews", to: adminRoute("reviews"), tone: "violet" },
  ].filter((a) => a.count > 0);

  const updatedLabel = lastUpdated
    ? lastUpdated.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const activePeriodLabel =
    PERIODS.find((p) => p.key === period)?.label || "This Month";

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
              Real-time overview of payments, refunds, orders, catalog stock and
              support queues.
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

        {/* ══ LOADING STATE ══ */}
        {loading ? (
          <PageLoader message="Loading dashboard analytics…" />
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
                  <span>
                    All caught up — no pending orders, tickets or stock alerts.
                  </span>
                </div>
              )}
            </section>

            {/* ══ DEDICATED PERIOD ANALYTICS HUB ══ */}
            <section className="rad-section" aria-label="Revenue and orders analytics">
              <div className="rad-analytics-head">
                <div className="rad-analytics-title-wrap">
                  <h2>Payments &amp; Orders Analytics</h2>
                  <p>
                    Showing live trends for <strong>{analytics.rangeLabel}</strong>
                  </p>
                </div>

                <div
                  className="rad-period-bar"
                  role="tablist"
                  aria-label="Analytics timeframe"
                >
                  {PERIODS.map((p) => {
                    const isActive = period === p.key;
                    return (
                      <button
                        key={p.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`rad-period-btn ${isActive ? "is-active" : ""}`}
                        onClick={() => setPeriod(p.key)}
                      >
                        {isActive && <Calendar size={13} aria-hidden="true" />}
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {analyticsPartialError && (
                <div className="rad-soft-warn" role="status">
                  <AlertTriangle size={15} />
                  <span>
                    Some orders or payments records could not be loaded. Refresh
                    to retry full analytics.
                  </span>
                </div>
              )}

              {/* 6 Period Financial & Order KPIs */}
              <div className="rad-fin-grid">
                <div className="rad-fin-card rad-tone--green">
                  <div className="rad-fin-top">
                    <span className="rad-fin-label">Received</span>
                    <span className="rad-fin-icon" aria-hidden="true">
                      <IndianRupee size={14} />
                    </span>
                  </div>
                  <div className="rad-fin-val">
                    {formatINR(analytics.paymentSummary.receivedAmt)}
                  </div>
                  <div className="rad-fin-sub">
                    {analytics.paymentSummary.receivedCount} paid{" "}
                    {analytics.paymentSummary.receivedCount === 1 ? "txn" : "txns"}
                  </div>
                </div>

                <div className="rad-fin-card rad-tone--amber">
                  <div className="rad-fin-top">
                    <span className="rad-fin-label">Pending</span>
                    <span className="rad-fin-icon" aria-hidden="true">
                      <Clock size={14} />
                    </span>
                  </div>
                  <div className="rad-fin-val">
                    {formatINR(analytics.paymentSummary.pendingAmt)}
                  </div>
                  <div className="rad-fin-sub">
                    {analytics.paymentSummary.pendingCount} awaiting payment
                  </div>
                </div>

                <div className="rad-fin-card rad-tone--rose">
                  <div className="rad-fin-top">
                    <span className="rad-fin-label">Refunded</span>
                    <span className="rad-fin-icon" aria-hidden="true">
                      <RotateCcw size={14} />
                    </span>
                  </div>
                  <div className="rad-fin-val">
                    {formatINR(analytics.paymentSummary.refundedAmt)}
                  </div>
                  <div className="rad-fin-sub">
                    {analytics.paymentSummary.refundedCount}{" "}
                    {analytics.paymentSummary.refundedCount === 1
                      ? "refund"
                      : "refunds"}
                  </div>
                </div>

                <div className="rad-fin-card rad-tone--maroon">
                  <div className="rad-fin-top">
                    <span className="rad-fin-label">Net Revenue</span>
                    <span className="rad-fin-icon" aria-hidden="true">
                      <Wallet size={14} />
                    </span>
                  </div>
                  <div className="rad-fin-val">
                    {formatINR(analytics.paymentSummary.netRevenue)}
                  </div>
                  <div className="rad-fin-sub">
                    Gross {formatINR(analytics.paymentSummary.grossCollected)}
                  </div>
                </div>

                <div className="rad-fin-card rad-tone--indigo">
                  <div className="rad-fin-top">
                    <span className="rad-fin-label">Orders</span>
                    <span className="rad-fin-icon" aria-hidden="true">
                      <ShoppingBag size={14} />
                    </span>
                  </div>
                  <div className="rad-fin-val">
                    {formatNum(analytics.orderSummary.total)}
                  </div>
                  <div className="rad-fin-sub">
                    {analytics.orderSummary.delivered} delivered
                  </div>
                </div>

                <div className="rad-fin-card rad-tone--violet">
                  <div className="rad-fin-top">
                    <span className="rad-fin-label">Avg Order</span>
                    <span className="rad-fin-icon" aria-hidden="true">
                      <TrendingUp size={14} />
                    </span>
                  </div>
                  <div className="rad-fin-val">
                    {formatINR(analytics.orderSummary.avgOrderValue)}
                  </div>
                  <div className="rad-fin-sub">
                    Excl. cancelled
                  </div>
                </div>
              </div>

              {/* PAYMENT GRAPHS ROW */}
              <div className="rad-chart-row">
                <div className="rad-chart-card">
                  <div className="rad-chart-head">
                    <div>
                      <h3>Payments Overview</h3>
                      <p>
                        Received, pending, refunded &amp; failed payments ·{" "}
                        {activePeriodLabel}
                      </p>
                    </div>
                    <Link to={adminRoute("payments")} className="rad-panel-link">
                      Payments <ArrowRight size={13} />
                    </Link>
                  </div>

                  <GroupedBarChart
                    buckets={analytics.paymentBuckets}
                    series={PAYMENT_SERIES}
                    formatValue={(v) => formatINR(v, v % 1 !== 0 ? 2 : 0)}
                    formatAxis={formatCompactINR}
                    isCurrency
                    emptyText={`No payments recorded for ${activePeriodLabel.toLowerCase()}.`}
                  />
                </div>

                <div className="rad-chart-card">
                  <div className="rad-chart-head">
                    <div>
                      <h3>Payment Status Mix</h3>
                      <p>Value share across transactions</p>
                    </div>
                    <span className="rad-chart-pill">
                      {analytics.paymentSummary.totalTxns} txns
                    </span>
                  </div>

                  <DonutChart
                    segments={analytics.paymentDonut}
                    totalLabel="Total Volume"
                    formatValue={(v) => formatINR(v)}
                    emptyText="No payments"
                  />
                </div>
              </div>

              {/* ORDERS GRAPHS ROW */}
              <div className="rad-chart-row">
                <div className="rad-chart-card">
                  <div className="rad-chart-head">
                    <div>
                      <h3>Orders Trend</h3>
                      <p>
                        Delivered, in-progress, cancelled &amp; returns ·{" "}
                        {activePeriodLabel}
                      </p>
                    </div>
                    <Link to={adminRoute("orders")} className="rad-panel-link">
                      Orders <ArrowRight size={13} />
                    </Link>
                  </div>

                  <GroupedBarChart
                    buckets={analytics.orderBuckets}
                    series={ORDER_SERIES}
                    formatValue={(v) => `${v} ${v === 1 ? "order" : "orders"}`}
                    formatAxis={formatCompactCount}
                    isCurrency={false}
                    emptyText={`No orders placed for ${activePeriodLabel.toLowerCase()}.`}
                  />
                </div>

                <div className="rad-chart-card">
                  <div className="rad-chart-head">
                    <div>
                      <h3>Order Status Mix</h3>
                      <p>Breakdown for {analytics.rangeLabel}</p>
                    </div>
                    <span className="rad-chart-pill">
                      {analytics.orderSummary.total} orders
                    </span>
                  </div>

                  <DonutChart
                    segments={analytics.orderDonut}
                    totalLabel="Period Orders"
                    centerValue={formatNum(analytics.orderSummary.total)}
                    formatValue={(v) => formatNum(v)}
                    emptyText="No orders"
                  />
                </div>
              </div>

              {/* WEBSITE VISITORS & LEADS GRAPHS ROW */}
              <div className="rad-chart-row">
                <div className="rad-chart-card">
                  <div className="rad-chart-head">
                    <div>
                      <h3>Visitors &amp; Email Leads Trend</h3>
                      <p>
                        Storefront visits vs subscribed leads · {activePeriodLabel}
                      </p>
                    </div>
                    <Link
                      to={adminRoute("campaigns/visitors")}
                      className="rad-panel-link"
                    >
                      Visitors &amp; Leads <ArrowRight size={13} />
                    </Link>
                  </div>

                  <GroupedBarChart
                    buckets={analytics.visitorBuckets}
                    series={VISITOR_SERIES}
                    formatValue={(v) => formatNum(v)}
                    formatAxis={formatCompactCount}
                    isCurrency={false}
                    emptyText={`No visitor traffic recorded for ${activePeriodLabel.toLowerCase()}.`}
                  />
                </div>

                <div className="rad-chart-card">
                  <div className="rad-chart-head">
                    <div>
                      <h3>Visitor Device Mix</h3>
                      <p>Mobile vs Desktop traffic · {analytics.rangeLabel}</p>
                    </div>
                    <span className="rad-chart-pill">
                      {analytics.visitorPeriod.visits} visits
                    </span>
                  </div>

                  <DonutChart
                    segments={analytics.visitorDeviceDonut}
                    totalLabel="Period Visits"
                    centerValue={formatNum(analytics.visitorPeriod.visits)}
                    formatValue={(v) => formatNum(v)}
                    emptyText="No visits"
                  />
                </div>
              </div>

              {/* PAYMENT METHODS + RETURNS/QC PIPELINE */}
              <div className="rad-split-row">
                <div className="rad-chart-card">
                  <div className="rad-chart-head">
                    <div>
                      <h3>Payment Methods</h3>
                      <p>Volume breakdown by checkout channel</p>
                    </div>
                    <span className="rad-chart-pill">
                      <CreditCard size={11} aria-hidden="true" />
                      <span>{activePeriodLabel}</span>
                    </span>
                  </div>

                  <MethodBreakdown
                    items={analytics.methodBreakdown}
                    formatValue={(v) => formatINR(v)}
                    emptyText={`No payment channel activity for ${activePeriodLabel.toLowerCase()}.`}
                  />
                </div>

                <div className="rad-chart-card">
                  <div className="rad-chart-head">
                    <div>
                      <h3>Returns &amp; Quality Check</h3>
                      <p>24-hour return window &amp; QC outcomes</p>
                    </div>
                    <Link to={adminRoute("orders")} className="rad-panel-link">
                      Review <ArrowRight size={13} />
                    </Link>
                  </div>

                  <div className="rad-qc-grid">
                    <div className="rad-qc-tile">
                      <div className="rad-qc-tile-top">
                        <span>Requested</span>
                        <span
                          className="rad-qc-dot"
                          style={{ backgroundColor: "#d97706" }}
                        />
                      </div>
                      <strong>{analytics.orderSummary.retRequested}</strong>
                      <small>Awaiting approval</small>
                    </div>

                    <div className="rad-qc-tile">
                      <div className="rad-qc-tile-top">
                        <span>Pickup / Transit</span>
                        <span
                          className="rad-qc-dot"
                          style={{ backgroundColor: "#7c3aed" }}
                        />
                      </div>
                      <strong>{analytics.orderSummary.retActivePickup}</strong>
                      <small>Scheduled or picked up</small>
                    </div>

                    <div className="rad-qc-tile">
                      <div className="rad-qc-tile-top">
                        <span>QC Passed</span>
                        <span
                          className="rad-qc-dot"
                          style={{ backgroundColor: "#15803d" }}
                        />
                      </div>
                      <strong>{analytics.orderSummary.qcPassed}</strong>
                      <small>Refunded to wallet</small>
                    </div>

                    <div className="rad-qc-tile">
                      <div className="rad-qc-tile-top">
                        <span>QC Failed / Rejected</span>
                        <span
                          className="rad-qc-dot"
                          style={{ backgroundColor: "#be123c" }}
                        />
                      </div>
                      <strong>{analytics.orderSummary.qcFailedOrRejected}</strong>
                      <small>No refund issued</small>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ══ PRIMARY KPI CARDS (ALL TIME) ══ */}
            <section className="rad-section">
              <div className="rad-sec-head">
                <h2>Store Performance</h2>
                <span>All time</span>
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
                          className={`rad-kpi-tag ${isAlert ? "is-alert" : ""}`}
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
              <div className="rad-panel">
                <div className="rad-panel-head">
                  <div>
                    <h3>Order Fulfilment</h3>
                    <p>All-time breakdown of {formatNum(totalOrders)} orders</p>
                  </div>
                  <Link to={adminRoute("orders")} className="rad-panel-link">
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
                      <strong>{formatNum(deliveredOrders)}</strong> ({deliveryRate}
                      %)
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

              <div className="rad-panel">
                <div className="rad-panel-head">
                  <div>
                    <h3>Queue Health</h3>
                    <p>Items waiting for admin action</p>
                  </div>
                </div>

                <div className="rad-health-list">
                  <Link to={adminRoute("products")} className="rad-health-row">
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

                  <Link to={adminRoute("contacts")} className="rad-health-row">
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

                  <Link to={adminRoute("reviews")} className="rad-health-row">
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

            {/* ── WEBSITE VISITORS & MARKETING LEADS ── */}
            <section className="rad-panel rad-visitors-panel" aria-label="Website Visitors and Marketing Leads">
              <div className="rad-panel-head">
                <div>
                  <h3>Website Visitors &amp; Marketing Leads</h3>
                  <p>
                    Live storefront traffic &amp; opted-in guests automatically
                    included in promotional email &amp; WhatsApp campaigns
                  </p>
                </div>
                <Link to={adminRoute("campaigns")} className="rad-panel-link">
                  <span>Send Campaign</span>
                  <ArrowRight size={14} />
                </Link>
              </div>

              <div className="rad-visitor-kpis">
                <div className="rad-visitor-kpi">
                  <span className="rad-visitor-kpi-ico rad-tone-ico--maroon">
                    <Globe size={16} />
                  </span>
                  <div>
                    <span className="rad-visitor-kpi-label">Total Website Visits</span>
                    <strong className="rad-visitor-kpi-val">
                      {formatNum(visitorSummary.totalVisits)}
                    </strong>
                  </div>
                </div>

                <div className="rad-visitor-kpi">
                  <span className="rad-visitor-kpi-ico rad-tone-ico--green">
                    <Mail size={16} />
                  </span>
                  <div>
                    <span className="rad-visitor-kpi-label">Subscribed Email Leads</span>
                    <strong className="rad-visitor-kpi-val">
                      {formatNum(visitorSummary.subscribedLeadsCount)}
                    </strong>
                  </div>
                </div>

                <div className="rad-visitor-kpi">
                  <span className="rad-visitor-kpi-ico rad-tone-ico--amber">
                    <TrendingUp size={16} />
                  </span>
                  <div>
                    <span className="rad-visitor-kpi-label">Lead Capture Rate</span>
                    <strong className="rad-visitor-kpi-val">
                      {visitorSummary.totalVisits > 0
                        ? `${Math.min(
                            100,
                            Math.round(
                              (visitorSummary.subscribedLeadsCount /
                                visitorSummary.totalVisits) *
                                100
                            )
                          )}%`
                        : "0%"}
                    </strong>
                  </div>
                </div>

                <div className="rad-visitor-kpi">
                  <span className="rad-visitor-kpi-ico rad-tone-ico--violet">
                    <Smartphone size={16} />
                  </span>
                  <div>
                    <span className="rad-visitor-kpi-label">WhatsApp-Ready Leads</span>
                    <strong className="rad-visitor-kpi-val">
                      {formatNum(
                        visitorSummary.leads.filter(
                          (l) => l.subscribed && l.phoneNumber
                        ).length
                      )}
                    </strong>
                  </div>
                </div>
              </div>

              {visitorSummary.leads.length === 0 ? (
                <div className="rad-visitor-empty">
                  No visitor email leads captured yet. Guests who subscribe from
                  the storefront offers banner will appear here automatically.
                </div>
              ) : (
                <div className="rad-visitor-table-wrap">
                  <table className="rad-visitor-table">
                    <thead>
                      <tr>
                        <th>Visitor</th>
                        <th>Email</th>
                        <th>WhatsApp / Phone</th>
                        <th>Source / Device</th>
                        <th>Visits</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visitorSummary.leads.slice(0, 8).map((lead) => (
                        <tr key={lead.id}>
                          <td data-label="Visitor">
                            <strong>{lead.fullName || "Storefront Guest"}</strong>
                          </td>
                          <td data-label="Email">{lead.email}</td>
                          <td data-label="Phone">
                            {lead.phoneNumber || <span className="rad-muted">—</span>}
                          </td>
                          <td data-label="Source">
                            <span className="rad-visitor-source">
                              {lead.utmSource || lead.sourcePage || "/"}
                              {lead.deviceType ? ` · ${lead.deviceType}` : ""}
                            </span>
                          </td>
                          <td data-label="Visits">{lead.visitCount || 1}</td>
                          <td data-label="Status">
                            <span
                              className={`rad-visitor-pill ${
                                lead.subscribed ? "is-sub" : "is-unsub"
                              }`}
                            >
                              {lead.subscribed ? "Subscribed" : "Unsubscribed"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
