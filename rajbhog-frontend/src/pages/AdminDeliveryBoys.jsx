import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Bike,
  CheckCircle2,
  History,
  IndianRupee,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  UserCheck,
  UserX,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  createDeliveryBoy,
  deleteDeliveryBoy,
  fetchDeliveryBoys,
  fetchRiderPayouts,
  recordRiderPayout,
  toggleDeliveryBoyStatus,
  updateDeliveryBoy,
} from "../api/admin/adminDeliveryApi";
import PageLoader from "../components/PageLoader";
import AdminSelect from "../components/AdminSelect";
import { getErrorMessage } from "../utils/getErrorMessage";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/AdminDeliveryBoys.css";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  phone: "",
  vehicleType: "BIKE",
  vehicleNumber: "",
  drivingLicenseNumber: "",
  monthlySalary: "",
  perDeliveryIncentive: "",
};

const VEHICLE_OPTIONS = [
  { value: "BIKE", label: "Bike / Motorcycle" },
  { value: "SCOOTER", label: "Scooter" },
  { value: "EV", label: "Electric Vehicle (EV)" },
  { value: "BICYCLE", label: "Bicycle" },
  { value: "VAN", label: "Delivery Van" },
];

const PAYOUT_TYPE_OPTIONS = [
  { value: "SALARY", label: "Monthly Salary" },
  { value: "INCENTIVE", label: "Delivery Incentive" },
  { value: "BONUS", label: "Performance Bonus" },
  { value: "REIMBURSEMENT", label: "Fuel / Reimbursement" },
];

const PAYOUT_METHOD_OPTIONS = [
  { value: "UPI", label: "UPI Transfer" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CASH", label: "Cash Payment" },
];

function currentMonthLabel() {
  return new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function fmtINR(val) {
  return `₹${Number(val || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function fmtDate(val) {
  if (!val) return "—";
  const str = String(val).trim();
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(str);
  const d = new Date(hasZone ? str : `${str}Z`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminDeliveryBoys() {
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Salary payout modal
  const [payoutTarget, setPayoutTarget] = useState(null);
  const [payoutForm, setPayoutForm] = useState({
    amount: "",
    payoutType: "SALARY",
    paymentMethod: "UPI",
    periodLabel: currentMonthLabel(),
    transactionRef: "",
    notes: "",
  });
  const [savingPayout, setSavingPayout] = useState(false);

  // Payout history modal
  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadRiders = useCallback((isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    fetchDeliveryBoys()
      .then((res) => setRiders(Array.isArray(res.data) ? res.data : []))
      .catch((err) =>
        toast.error(getErrorMessage(err, "Failed to load delivery partners")),
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    fetchDeliveryBoys()
      .then((res) => {
        if (active) setRiders(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        if (active) {
          toast.error(getErrorMessage(err, "Failed to load delivery partners"));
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
      "RIDER_UPDATED",
      "RIDER_LOCATION",
      "ORDER_ASSIGNED",
      "ORDER_STATUS",
      "RETURN_PICKED_UP",
      "QC_PASSED",
      "QC_FAILED",
      "PAYOUT_CREDITED",
    ],
    () => {
      fetchDeliveryBoys()
        .then((res) => setRiders(Array.isArray(res.data) ? res.data : []))
        .catch(() => {});
    },
  );

  const stats = useMemo(() => {
    const total = riders.length;
    const activeCount = riders.filter((r) => r.active).length;
    const activeDeliveries = riders.reduce(
      (sum, r) => sum + Number(r.activeDeliveries || 0),
      0,
    );
    const pendingSalaryDue = riders.reduce(
      (sum, r) => sum + Number(r.estimatedMonthlyDue || 0),
      0,
    );
    return { total, activeCount, activeDeliveries, pendingSalaryDue };
  }, [riders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return riders.filter((r) => {
      if (statusFilter === "ACTIVE" && !r.active) return false;
      if (statusFilter === "INACTIVE" && r.active) return false;
      if (!q) return true;
      return (
        String(r.fullName || "").toLowerCase().includes(q) ||
        String(r.email || "").toLowerCase().includes(q) ||
        String(r.phone || "").toLowerCase().includes(q) ||
        String(r.vehicleNumber || "").toLowerCase().includes(q)
      );
    });
  }, [riders, search, statusFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (rider) => {
    setEditing(rider);
    setForm({
      fullName: rider.fullName || "",
      email: rider.email || "",
      phone: rider.phone || "",
      vehicleType: rider.vehicleType || "BIKE",
      vehicleNumber: rider.vehicleNumber || "",
      drivingLicenseNumber: rider.drivingLicenseNumber || "",
      monthlySalary: rider.monthlySalary != null ? String(rider.monthlySalary) : "",
      perDeliveryIncentive:
        rider.perDeliveryIncentive != null
          ? String(rider.perDeliveryIncentive)
          : "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      toast.error("Please enter the delivery partner's full name");
      return;
    }
    if (!editing && !form.email.trim()) {
      toast.error("Please enter an email address for OTP login");
      return;
    }

    const payload = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      vehicleType: form.vehicleType,
      vehicleNumber: form.vehicleNumber.trim(),
      drivingLicenseNumber: form.drivingLicenseNumber.trim(),
      monthlySalary: form.monthlySalary ? Number(form.monthlySalary) : 0,
      perDeliveryIncentive: form.perDeliveryIncentive
        ? Number(form.perDeliveryIncentive)
        : 0,
    };

    setSaving(true);
    try {
      if (editing) {
        await updateDeliveryBoy(editing.id, {
          ...payload,
          active: editing.active,
        });
        toast.success("Delivery partner & salary updated");
      } else {
        await createDeliveryBoy({
          ...payload,
          email: form.email.trim().toLowerCase(),
        });
        toast.success("Delivery partner added! They can now sign in with OTP.");
      }
      setModalOpen(false);
      loadRiders(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to save delivery partner"));
    } finally {
      setSaving(false);
    }
  };

  const openPayoutModal = (rider) => {
    setPayoutTarget(rider);
    setPayoutForm({
      amount:
        Number(rider.estimatedMonthlyDue || 0) > 0
          ? String(rider.estimatedMonthlyDue)
          : "",
      payoutType: "SALARY",
      paymentMethod: rider.upiId ? "UPI" : "BANK_TRANSFER",
      periodLabel: currentMonthLabel(),
      transactionRef: "",
      notes: "",
    });
  };

  const handleSubmitPayout = async (e) => {
    e.preventDefault();
    if (!payoutTarget) return;
    if (!payoutForm.amount || Number(payoutForm.amount) <= 0) {
      toast.error("Enter a valid payout amount");
      return;
    }
    setSavingPayout(true);
    try {
      await recordRiderPayout(payoutTarget.id, {
        amount: Number(payoutForm.amount),
        payoutType: payoutForm.payoutType,
        paymentMethod: payoutForm.paymentMethod,
        periodLabel: payoutForm.periodLabel.trim() || currentMonthLabel(),
        transactionRef: payoutForm.transactionRef.trim(),
        notes: payoutForm.notes.trim(),
      });
      toast.success(
        `Recorded ${fmtINR(payoutForm.amount)} ${payoutForm.payoutType} payout for ${payoutTarget.fullName}!`,
      );
      setPayoutTarget(null);
      loadRiders(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to record payout"));
    } finally {
      setSavingPayout(false);
    }
  };

  const openHistoryModal = async (rider) => {
    setHistoryTarget(rider);
    setLoadingHistory(true);
    setHistoryRows([]);
    try {
      const res = await fetchRiderPayouts(rider.id);
      setHistoryRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load payout history"));
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleToggleStatus = async (rider) => {
    setBusyId(rider.id);
    try {
      await toggleDeliveryBoyStatus(rider.id, !rider.active);
      toast.success(
        rider.active
          ? `${rider.fullName} deactivated`
          : `${rider.fullName} activated`,
      );
      loadRiders(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update status"));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteDeliveryBoy(deleteTarget.id);
      toast.success(`${deleteTarget.fullName} removed`);
      setDeleteTarget(null);
      loadRiders(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to delete delivery partner"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="radb-page">
      <div className="radb-container">
        <header className="radb-hero">
          <div>
            <span className="radb-eyebrow">
              <Sparkles size={11} />
              <span>Admin Only · Fleet &amp; Payroll</span>
            </span>
            <h1 className="radb-title">
              Delivery <em>Boys</em>
            </h1>
            <p className="radb-sub">
              Manage delivery partners, live GPS status, monthly salaries,
              per-delivery incentives, and payout history.
            </p>
          </div>

          <div className="radb-hero-actions">
            <button
              type="button"
              className="radb-btn-ghost"
              onClick={() => loadRiders(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw
                size={14}
                className={refreshing ? "radb-spin" : ""}
              />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
            <button
              type="button"
              className="radb-btn-gold"
              onClick={openCreateModal}
            >
              <Plus size={15} />
              <span>Add Delivery Boy</span>
            </button>
          </div>
        </header>

        {loading ? (
          <PageLoader message="Loading delivery partners…" />
        ) : (
          <>
            <section className="radb-kpi-grid">
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-maroon">
                  <Users size={19} />
                </span>
                <div>
                  <strong>{stats.total}</strong>
                  <span>Total Riders</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-green">
                  <UserCheck size={19} />
                </span>
                <div>
                  <strong>{stats.activeCount}</strong>
                  <span>Active Accounts</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-amber">
                  <Truck size={19} />
                </span>
                <div>
                  <strong>{stats.activeDeliveries}</strong>
                  <span>Active Deliveries</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-violet">
                  <Wallet size={19} />
                </span>
                <div>
                  <strong>{fmtINR(stats.pendingSalaryDue)}</strong>
                  <span>Pending Salaries</span>
                </div>
              </div>
            </section>

            <section className="radb-toolbar">
              <div className="radb-search">
                <Search size={15} className="radb-search-ico" />
                <input
                  type="text"
                  placeholder="Search by name, email, phone, or vehicle no…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="radb-tabs" role="tablist">
                {[
                  { key: "ALL", label: "All" },
                  { key: "ACTIVE", label: "Active" },
                  { key: "INACTIVE", label: "Inactive" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === tab.key}
                    className={`radb-tab ${
                      statusFilter === tab.key ? "is-active" : ""
                    }`}
                    onClick={() => setStatusFilter(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </section>

            {filtered.length === 0 ? (
              <div className="radb-empty">
                <span className="radb-empty-ico">
                  <Truck size={24} />
                </span>
                <h3>
                  {riders.length === 0
                    ? "No delivery boys added yet"
                    : "No matching riders found"}
                </h3>
                <p>
                  {riders.length === 0
                    ? "Create your first delivery partner account with salary & vehicle details."
                    : "Try clearing your search or status filter."}
                </p>
                {riders.length === 0 && (
                  <button
                    type="button"
                    className="radb-btn-primary"
                    onClick={openCreateModal}
                  >
                    <Plus size={15} />
                    <span>Add First Delivery Boy</span>
                  </button>
                )}
              </div>
            ) : (
              <section className="radb-grid">
                {filtered.map((rider) => (
                  <article
                    key={rider.id}
                    className={`radb-card ${rider.active ? "" : "is-inactive"}`}
                  >
                    <div className="radb-card-head">
                      <div className="radb-rider-id">
                        <span className="radb-avatar">
                          {(rider.fullName || "R").charAt(0).toUpperCase()}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <h3>{rider.fullName}</h3>
                          <p>
                            <ShieldCheck size={12} />{" "}
                            {rider.onDuty ? "On Duty (Live)" : "Offline"}
                            {rider.vehicleType ? ` · ${rider.vehicleType}` : ""}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`radb-status-pill ${
                          rider.active ? "is-active" : "is-inactive"
                        }`}
                      >
                        {rider.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="radb-contact-row">
                      <a
                        href={`mailto:${rider.email}`}
                        className="radb-contact-chip"
                      >
                        <Mail size={13} />
                        <span>{rider.email}</span>
                      </a>
                      {rider.phone && (
                        <a
                          href={`tel:${rider.phone}`}
                          className="radb-contact-chip"
                        >
                          <Phone size={13} />
                          <span>{rider.phone}</span>
                        </a>
                      )}
                      {rider.vehicleNumber && (
                        <span className="radb-contact-chip">
                          <Bike size={13} />
                          <span>{rider.vehicleNumber}</span>
                        </span>
                      )}
                      {rider.drivingLicenseNumber && (
                        <span className="radb-contact-chip">
                          <ShieldCheck size={13} />
                          <span>DL: {rider.drivingLicenseNumber}</span>
                        </span>
                      )}
                      {rider.currentLatitude != null &&
                        rider.currentLongitude != null && (
                          <a
                            href={`https://www.google.com/maps?q=${rider.currentLatitude},${rider.currentLongitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="radb-contact-chip"
                            style={{ color: "#15803d" }}
                          >
                            <MapPin size={13} />
                            <span>Live Map</span>
                          </a>
                        )}
                    </div>

                    {/* SALARY & PAYROLL STRIP */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                        gap: 8,
                        padding: "10px 12px",
                        borderRadius: 13,
                        background: "#fef5d8",
                        border: "1px solid #fde68a",
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontSize: "0.66rem",
                            fontWeight: 800,
                            color: "#92400e",
                            textTransform: "uppercase",
                          }}
                        >
                          Salary/mo
                        </span>
                        <strong
                          style={{
                            display: "block",
                            fontSize: "0.95rem",
                            color: "#1e0d12",
                          }}
                        >
                          {fmtINR(rider.monthlySalary)}
                        </strong>
                      </div>
                      <div>
                        <span
                          style={{
                            fontSize: "0.66rem",
                            fontWeight: 800,
                            color: "#92400e",
                            textTransform: "uppercase",
                          }}
                        >
                          Paid (Mo)
                        </span>
                        <strong
                          style={{
                            display: "block",
                            fontSize: "0.95rem",
                            color: "#15803d",
                          }}
                        >
                          {fmtINR(rider.paidThisMonth)}
                        </strong>
                      </div>
                      <div>
                        <span
                          style={{
                            fontSize: "0.66rem",
                            fontWeight: 800,
                            color: "#92400e",
                            textTransform: "uppercase",
                          }}
                        >
                          Est. Due
                        </span>
                        <strong
                          style={{
                            display: "block",
                            fontSize: "0.95rem",
                            color:
                              Number(rider.estimatedMonthlyDue || 0) > 0
                                ? "#be123c"
                                : "#15803d",
                          }}
                        >
                          {fmtINR(rider.estimatedMonthlyDue)}
                        </strong>
                      </div>
                    </div>

                    <div className="radb-stats-strip">
                      <div className="radb-stat-box">
                        <strong>{rider.activeDeliveries || 0}</strong>
                        <span>Active</span>
                      </div>
                      <div className="radb-stat-box">
                        <strong>{rider.completedDeliveries || 0}</strong>
                        <span>Delivered</span>
                      </div>
                      <div className="radb-stat-box">
                        <strong>{rider.pendingPickups || 0}</strong>
                        <span>Pickups</span>
                      </div>
                      <div className="radb-stat-box">
                        <strong>{rider.qcCompleted || 0}</strong>
                        <span>QC Done</span>
                      </div>
                    </div>

                    <div className="radb-card-foot">
                      <button
                        type="button"
                        className="radb-btn-gold"
                        onClick={() => openPayoutModal(rider)}
                      >
                        <IndianRupee size={13} />
                        <span>Pay Salary</span>
                      </button>

                      <button
                        type="button"
                        className="radb-btn-outline"
                        onClick={() => openHistoryModal(rider)}
                      >
                        <History size={13} />
                        <span>History</span>
                      </button>

                      <button
                        type="button"
                        className="radb-btn-outline"
                        onClick={() => openEditModal(rider)}
                        disabled={busyId === rider.id}
                      >
                        <Pencil size={13} />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        className={
                          rider.active ? "radb-btn-outline" : "radb-btn-primary"
                        }
                        onClick={() => handleToggleStatus(rider)}
                        disabled={busyId === rider.id}
                      >
                        {rider.active ? (
                          <>
                            <UserX size={13} />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={13} />
                            <span>Activate</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="radb-btn-danger"
                        onClick={() => setDeleteTarget(rider)}
                        disabled={busyId === rider.id}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </>
        )}
      </div>

      {/* ADD / EDIT RIDER MODAL */}
      {modalOpen && (
        <div
          className="radb-backdrop"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="radb-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="radb-modal-head">
              <h3>{editing ? "Edit Delivery Boy" : "Add Delivery Boy"}</h3>
              <button
                type="button"
                className="radb-icon-close"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="radb-modal-body">
                <div className="radb-field">
                  <label>Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ravi Kumar"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, fullName: e.target.value }))
                    }
                  />
                </div>

                <div className="radb-field">
                  <label>Email Address</label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editing)}
                    placeholder="e.g. ravi.delivery@gmail.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                  />
                </div>

                <div className="radb-field">
                  <label>Mobile Number</label>
                  <input
                    type="tel"
                    placeholder="9876543210"
                    maxLength={15}
                    value={form.phone}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, phone: e.target.value }))
                    }
                  />
                </div>

                <div className="radb-row-2">
                  <div className="radb-field">
                    <label>Vehicle Type</label>
                    <AdminSelect
                      icon={Bike}
                      value={form.vehicleType}
                      options={VEHICLE_OPTIONS}
                      fullWidth
                      ariaLabel="Select vehicle type"
                      onChange={(val) =>
                        setForm((f) => ({ ...f, vehicleType: val }))
                      }
                    />
                  </div>
                  <div className="radb-field">
                    <label>Vehicle Number</label>
                    <input
                      type="text"
                      placeholder="BR-24-AB-1234"
                      value={form.vehicleNumber}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, vehicleNumber: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="radb-field">
                  <label>Driving License Number</label>
                  <input
                    type="text"
                    placeholder="e.g. BR2420220012345"
                    value={form.drivingLicenseNumber}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        drivingLicenseNumber: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="radb-row-2">
                  <div className="radb-field">
                    <label>Monthly Salary (₹)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="12000"
                      value={form.monthlySalary}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, monthlySalary: e.target.value }))
                      }
                    />
                  </div>
                  <div className="radb-field">
                    <label>Per-Delivery Bonus (₹)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="20"
                      value={form.perDeliveryIncentive}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          perDeliveryIncentive: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="radb-modal-foot">
                <button
                  type="button"
                  className="radb-btn-outline"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="radb-btn-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving…"
                    : editing
                      ? "Save Changes"
                      : "Create Delivery Boy"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD SALARY / INCENTIVE PAYOUT MODAL */}
      {payoutTarget && (
        <div
          className="radb-backdrop"
          onClick={() => !savingPayout && setPayoutTarget(null)}
        >
          <div
            className="radb-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="radb-modal-head">
              <h3>Pay {payoutTarget.fullName}</h3>
              <button
                type="button"
                className="radb-icon-close"
                onClick={() => setPayoutTarget(null)}
                disabled={savingPayout}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitPayout}>
              <div className="radb-modal-body">
                {(payoutTarget.upiId || payoutTarget.bankAccountNumber) && (
                  <div className="radb-note">
                    {payoutTarget.upiId && (
                      <div>
                        UPI: <strong>{payoutTarget.upiId}</strong>
                      </div>
                    )}
                    {payoutTarget.bankAccountNumber && (
                      <div>
                        Bank: <strong>{payoutTarget.bankName}</strong> · A/C{" "}
                        {payoutTarget.bankAccountNumber} ({payoutTarget.bankIfsc})
                      </div>
                    )}
                  </div>
                )}

                <div className="radb-row-2">
                  <div className="radb-field">
                    <label>Amount (₹)</label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={payoutForm.amount}
                      onChange={(e) =>
                        setPayoutForm((p) => ({ ...p, amount: e.target.value }))
                      }
                    />
                  </div>
                  <div className="radb-field">
                    <label>Type</label>
                    <AdminSelect
                      value={payoutForm.payoutType}
                      options={PAYOUT_TYPE_OPTIONS}
                      fullWidth
                      ariaLabel="Select payout type"
                      onChange={(val) =>
                        setPayoutForm((p) => ({ ...p, payoutType: val }))
                      }
                    />
                  </div>
                </div>

                <div className="radb-row-2">
                  <div className="radb-field">
                    <label>Method</label>
                    <AdminSelect
                      value={payoutForm.paymentMethod}
                      options={PAYOUT_METHOD_OPTIONS}
                      fullWidth
                      ariaLabel="Select payment method"
                      onChange={(val) =>
                        setPayoutForm((p) => ({ ...p, paymentMethod: val }))
                      }
                    />
                  </div>
                  <div className="radb-field">
                    <label>Month / Period</label>
                    <input
                      type="text"
                      required
                      value={payoutForm.periodLabel}
                      onChange={(e) =>
                        setPayoutForm((p) => ({
                          ...p,
                          periodLabel: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="radb-field">
                  <label>Transaction Ref (optional)</label>
                  <input
                    type="text"
                    placeholder="UTR / Cash voucher no."
                    value={payoutForm.transactionRef}
                    onChange={(e) =>
                      setPayoutForm((p) => ({
                        ...p,
                        transactionRef: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="radb-field">
                  <label>Notes (optional)</label>
                  <input
                    type="text"
                    placeholder="Any remarks…"
                    value={payoutForm.notes}
                    onChange={(e) =>
                      setPayoutForm((p) => ({ ...p, notes: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="radb-modal-foot">
                <button
                  type="button"
                  className="radb-btn-outline"
                  onClick={() => setPayoutTarget(null)}
                  disabled={savingPayout}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="radb-btn-primary"
                  disabled={savingPayout}
                >
                  {savingPayout ? "Recording…" : "Record Payout"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYOUT HISTORY MODAL */}
      {historyTarget && (
        <div
          className="radb-backdrop"
          onClick={() => setHistoryTarget(null)}
        >
          <div
            className="radb-modal"
            style={{ maxWidth: 520 }}
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="radb-modal-head">
              <h3>Payout History · {historyTarget.fullName}</h3>
              <button
                type="button"
                className="radb-icon-close"
                onClick={() => setHistoryTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="radb-modal-body">
              {loadingHistory ? (
                <PageLoader compact message="Loading payouts…" />
              ) : historyRows.length === 0 ? (
                <p style={{ color: "#766267", fontSize: "0.86rem" }}>
                  No salary or incentive payouts recorded yet.
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    maxHeight: 340,
                    overflowY: "auto",
                  }}
                >
                  {historyRows.map((row) => (
                    <div
                      key={row.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                        padding: "11px 13px",
                        borderRadius: 12,
                        background: "#fcf8f2",
                        border: "1px solid #efe4d5",
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: "0.84rem" }}>
                          {row.payoutType} · {row.periodLabel}
                        </strong>
                        <p
                          style={{
                            fontSize: "0.73rem",
                            color: "#766267",
                            marginTop: 2,
                          }}
                        >
                          {fmtDate(row.paidAt)} ·{" "}
                          {row.paymentMethod?.replace(/_/g, " ")}
                          {row.transactionRef ? ` · ${row.transactionRef}` : ""}
                        </p>
                      </div>
                      <strong
                        style={{
                          fontSize: "0.96rem",
                          color: "#15803d",
                          fontWeight: 800,
                        }}
                      >
                        {fmtINR(row.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="radb-modal-foot">
              <button
                type="button"
                className="radb-btn-outline"
                onClick={() => setHistoryTarget(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deleteTarget && (
        <div
          className="radb-backdrop"
          onClick={() => busyId == null && setDeleteTarget(null)}
        >
          <div
            className="radb-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="radb-modal-head">
              <h3>Remove Delivery Boy</h3>
              <button
                type="button"
                className="radb-icon-close"
                onClick={() => setDeleteTarget(null)}
                disabled={busyId != null}
              >
                <X size={16} />
              </button>
            </div>
            <div className="radb-modal-body">
              <p style={{ fontSize: "0.88rem", color: "#4a3a3f", lineHeight: 1.5 }}>
                Remove <strong>{deleteTarget.fullName}</strong> (
                {deleteTarget.email})? Riders with assigned orders or payout
                history cannot be deleted — deactivate them instead.
              </p>
            </div>
            <div className="radb-modal-foot">
              <button
                type="button"
                className="radb-btn-outline"
                onClick={() => setDeleteTarget(null)}
                disabled={busyId != null}
              >
                Cancel
              </button>
              <button
                type="button"
                className="radb-btn-danger"
                onClick={handleConfirmDelete}
                disabled={busyId != null}
              >
                {busyId != null ? "Removing…" : "Yes, Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
