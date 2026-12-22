import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  ExternalLink,
  IndianRupee,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import {
  fetchAssignedOrders,
  fetchDeliveryDashboard,
  markOrderDelivered,
  markReturnOrderPickedUp,
  startOrderDelivery,
  submitReturnQualityCheck,
} from "../api/delivery/deliveryApi";
import PageLoader from "../components/PageLoader";
import { getErrorMessage } from "../utils/getErrorMessage";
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

function badgeTone(status = "") {
  const s = status.toUpperCase();
  if (s === "DELIVERED" || s === "QC_PASSED") return "green";
  if (s === "OUT_FOR_DELIVERY") return "sky";
  if (s === "PICKUP_SCHEDULED" || s === "RETURN_PICKED_UP" || s === "RETURN_APPROVED") {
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
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [tab, setTab] = useState(defaultTab);
  const [search, setSearch] = useState("");
  const [expandedItems, setExpandedItems] = useState({});
  const [busyOrder, setBusyOrder] = useState(null);

  // Deliver confirmation modal (enforces explicit COD collection confirmation)
  const [deliverModal, setDeliverModal] = useState(null);
  const [codChecked, setCodChecked] = useState(false);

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
    Promise.all([fetchDeliveryDashboard(), fetchAssignedOrders()])
      .then(([dashRes, ordersRes]) => {
        setDashboard(dashRes.data || null);
        setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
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
    Promise.all([fetchDeliveryDashboard(), fetchAssignedOrders()])
      .then(([dashRes, ordersRes]) => {
        if (!active) return;
        setDashboard(dashRes.data || null);
        setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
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

  const openDeliverModal = (order) => {
    setDeliverModal(order);
    setCodChecked(false);
  };

  const handleConfirmDelivered = async () => {
    if (!deliverModal) return;
    const needsCod = Number(deliverModal.codAmountToCollect || 0) > 0;
    if (needsCod && !codChecked) {
      toast.error("Please confirm you collected the COD cash payment");
      return;
    }
    setBusyOrder(deliverModal.orderNumber);
    try {
      await markOrderDelivered(deliverModal.orderNumber, needsCod);
      toast.success(`Order #${deliverModal.orderNumber} marked delivered!`);
      setDeliverModal(null);
      loadAll(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to mark delivered"));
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
    if (!qcPassed && !qcNotes.trim()) {
      toast.error("Please add a short reason why the item failed quality check");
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
              Manage your assigned deliveries, COD collections, and return
              quality checks in real time.
            </p>
          </div>

          <div className="rdb-hero-right">
            <span className="rdb-live-pill">
              <span className="rdb-live-dot" aria-hidden="true" />
              <span>On Duty</span>
            </span>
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

              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-green">
                    <CheckCircle2 size={18} />
                  </span>
                </div>
                <strong>{dashboard?.deliveredToday || 0}</strong>
                <span>Delivered Today</span>
                <small>{dashboard?.totalDelivered || 0} all time</small>
              </div>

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
              <section className="rdb-grid">
                {filteredOrders.map((o) => {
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
                            ? "COD · Collect Cash"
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
                            style={{ flexShrink: 0, marginTop: 2, color: "#6d1431" }}
                          />
                          <span>{o.deliveryAddress || "No address provided"}</span>
                        </div>
                      </div>

                      {/* RETURN REASON / QC NOTES */}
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

                      {/* EXPANDABLE ITEMS */}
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
                          <div className="rdb-items-list" style={{ marginTop: 6 }}>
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

                      {/* CONTEXTUAL ACTIONS */}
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

                        {status === "OUT_FOR_DELIVERY" && (
                          <button
                            type="button"
                            className="rdb-act-btn is-success"
                            disabled={isBusy}
                            onClick={() => openDeliverModal(o)}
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
                            <span>{isBusy ? "Updating…" : "Mark Picked Up"}</span>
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
                              {fmtDateTime(o.qcCheckedAt || o.deliveredAt || o.createdAt)}
                            </span>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </>
        )}
      </div>

      {/* DELIVER / COD CONFIRM MODAL */}
      {deliverModal && (
        <div
          className="rdb-backdrop"
          onClick={() => !busyOrder && setDeliverModal(null)}
        >
          <div
            className="rdb-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rdb-modal-head">
              <h3>Confirm Delivery</h3>
              <button
                type="button"
                className="rdb-close-btn"
                onClick={() => setDeliverModal(null)}
                disabled={Boolean(busyOrder)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="rdb-modal-body">
              <p style={{ fontSize: "0.88rem", color: "#4a3a3f" }}>
                Confirm handing over order{" "}
                <strong>#{deliverModal.orderNumber}</strong> to{" "}
                <strong>{deliverModal.customerName || "the customer"}</strong>.
              </p>
              {Number(deliverModal.codAmountToCollect || 0) > 0 && (
                <label className="rdb-check-row">
                  <input
                    type="checkbox"
                    checked={codChecked}
                    onChange={(e) => setCodChecked(e.target.checked)}
                  />
                  <span>
                    I have collected{" "}
                    <strong>{fmtINR(deliverModal.codAmountToCollect)}</strong> in
                    cash/UPI for this COD order.
                  </span>
                </label>
              )}
            </div>
            <div className="rdb-modal-foot">
              <button
                type="button"
                className="rdb-act-btn is-outline"
                style={{ flex: "none" }}
                onClick={() => setDeliverModal(null)}
                disabled={Boolean(busyOrder)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rdb-act-btn is-success"
                style={{ flex: "none" }}
                onClick={handleConfirmDelivered}
                disabled={Boolean(busyOrder)}
              >
                {busyOrder ? "Saving…" : "Confirm Delivered"}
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
                className={`rdb-act-btn ${qcPassed ? "is-success" : "is-danger"}`}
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
