import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Bike,
  Eye,
  FileText,
  History,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  Trash2,
  Truck,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  applyRiderSalaryHike,
  createDeliveryBoy,
  deleteDeliveryBoy,
  fetchAdminSalarySlipBlob,
  fetchDeliveryBoys,
  fetchRiderPayouts,
  recordRiderPayout,
  toggleDeliveryBoyStatus,
  updateDeliveryBoy,
} from "../api/admin/adminDeliveryApi";
import PageLoader from "../components/PageLoader";
import AdminSelect from "../components/AdminSelect";
import Pagination from "../components/Pagination";
import RiderDetailsModal from "../components/RiderDetailsModal";
import RiderPayoutDestinationCard from "../components/RiderPayoutDestinationCard";
import SalarySlipModal from "../components/SalarySlipModal";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import { getErrorMessage } from "../utils/getErrorMessage";
import {
  firstError,
  validateDrivingLicense,
  validateEmail,
  validateName,
  validateNumber,
  validatePhone,
  validateText,
  validateVehicleNumber,
} from "../utils/validators";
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
  const debouncedSearch = useDebounce(search, 300);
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

  // Salary hike modal
  const [hikeTarget, setHikeTarget] = useState(null);
  const [hikePercent, setHikePercent] = useState("10");
  const [hikeNotes, setHikeNotes] = useState("");
  const [savingHike, setSavingHike] = useState(false);
  const [slipPayout, setSlipPayout] = useState(null);
  const [viewRider, setViewRider] = useState(null);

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
    const q = debouncedSearch.trim().toLowerCase();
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
  }, [riders, debouncedSearch, statusFilter]);

  const pagination = usePagination(filtered, 6);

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
    const isBicycle = form.vehicleType === "BICYCLE";
    const riderErrs = {
      fullName: validateName(form.fullName, { label: "Full name", required: true }),
      email: editing ? "" : validateEmail(form.email, { label: "Email address", required: true }),
      phone: validatePhone(form.phone, { label: "Mobile number", required: false, strictIndian: true }),
      vehicleNumber: isBicycle
        ? ""
        : validateVehicleNumber(form.vehicleNumber, { required: false }),
      drivingLicenseNumber: isBicycle
        ? ""
        : validateDrivingLicense(form.drivingLicenseNumber, { required: false }),
      monthlySalary: validateNumber(form.monthlySalary, {
        label: "Monthly salary",
        required: false,
        min: 0,
      }),
      perDeliveryIncentive: validateNumber(form.perDeliveryIncentive, {
        label: "Per-delivery bonus",
        required: false,
        min: 0,
      }),
    };
    const err = firstError(riderErrs);
    if (err) {
      toast.error(err);
      return;
    }

    const payload = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      vehicleType: form.vehicleType,
      vehicleNumber: form.vehicleNumber.trim().toUpperCase(),
      drivingLicenseNumber: form.drivingLicenseNumber.trim().toUpperCase(),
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
    const payoutErr = firstError({
      amount: validateNumber(payoutForm.amount, { label: "Payout amount", required: true, positive: true }),
      periodLabel: validateText(payoutForm.periodLabel, { label: "Month / Period", required: true, min: 3, max: 60 }),
    });
    if (payoutErr) {
      toast.error(payoutErr);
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

  const openHikeModal = (rider) => {
    setHikeTarget(rider);
    setHikePercent(
      String(
        Number(rider.recommendedHikePercent || 0) > 0
          ? rider.recommendedHikePercent
          : 5,
      ),
    );
    setHikeNotes(rider.hikeTierLabel || "");
  };

  const handleApplyHike = async (e) => {
    e.preventDefault();
    if (!hikeTarget) return;
    const pct = Number(hikePercent);
    if (!Number.isFinite(pct) || pct < 1 || pct > 100) {
      toast.error("Enter a valid hike percentage (1–100)");
      return;
    }
    setSavingHike(true);
    try {
      await applyRiderSalaryHike(hikeTarget.id, {
        percent: Math.round(pct),
        notes: hikeNotes.trim(),
      });
      toast.success(
        `Awarded +${Math.round(pct)}% salary hike to ${hikeTarget.fullName}!`,
      );
      setHikeTarget(null);
      loadRiders(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to apply salary hike"));
    } finally {
      setSavingHike(false);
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
              <>
                <div className="radb-table-wrap">
                  <div className="radb-table-scroll">
                    <table className="radb-table">
                      <thead>
                        <tr>
                          <th style={{ width: 56 }}>S.No.</th>
                          <th>Rider ID</th>
                          <th>Rider</th>
                          <th>Contact</th>
                          <th>Vehicle &amp; DL</th>
                          <th>Rating &amp; 8h Attend.</th>
                          <th>Workload</th>
                          <th>Salary / Paid / Due</th>
                          <th>Duty &amp; Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagination.paginatedItems.map((rider, idx) => (
                          <tr key={rider.id}>
                            <td style={{ fontWeight: 700, color: "#766267", whiteSpace: "nowrap" }}>
                              {(pagination.page - 1) * pagination.pageSize + idx + 1}
                            </td>
                            <td style={{ whiteSpace: "nowrap" }}>
                              <span
                                style={{
                                  display: "inline-block",
                                  padding: "3px 8px",
                                  borderRadius: 999,
                                  background: "#faedf1",
                                  color: "#6d1431",
                                  fontFamily: "ui-monospace, monospace",
                                  fontSize: "0.72rem",
                                  fontWeight: 800,
                                }}
                              >
                                RB-RIDER-{String(rider.id).padStart(3, "0")}
                              </span>
                            </td>
                            <td className="radb-td-name">
                              <strong>{rider.fullName}</strong>
                              <span>{rider.email}</span>
                            </td>
                            <td className="radb-td-name">
                              <span>
                                {rider.phone ? (
                                  <a
                                    href={`tel:${rider.phone}`}
                                    style={{ color: "#6d1431", fontWeight: 700, textDecoration: "none" }}
                                  >
                                    {rider.phone}
                                  </a>
                                ) : (
                                  "—"
                                )}
                              </span>
                              {rider.currentLatitude != null &&
                                rider.currentLongitude != null && (
                                  <a
                                    href={`https://www.google.com/maps?q=${rider.currentLatitude},${rider.currentLongitude}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{ fontSize: "0.71rem", color: "#15803d", fontWeight: 700, textDecoration: "none" }}
                                  >
                                    Live Map ↗
                                  </a>
                                )}
                            </td>
                            <td className="radb-td-name">
                              <strong>
                                {[rider.vehicleType, rider.vehicleNumber]
                                  .filter(Boolean)
                                  .join(" · ") || "—"}
                              </strong>
                              <span>
                                {rider.drivingLicenseNumber
                                  ? `DL: ${rider.drivingLicenseNumber}`
                                  : "No DL added"}
                              </span>
                            </td>
                            <td className="radb-td-name">
                              <strong>
                                {rider.ratingCount > 0
                                  ? `★ ${rider.averageRating} (${rider.ratingCount})`
                                  : "No ratings"}
                              </strong>
                              <span>
                                {rider.attendancePercent || 0}% attend ·{" "}
                                {rider.fullDaysThisMonth || 0}F/
                                {rider.halfDaysThisMonth || 0}H/
                                {rider.absentDaysThisMonth || 0}A
                              </span>
                              {Number(rider.recommendedHikePercent || 0) > 0 && (
                                <span
                                  style={{
                                    color: "#15803d",
                                    fontWeight: 800,
                                    fontSize: "0.7rem",
                                  }}
                                >
                                  Hike eligible: +{rider.recommendedHikePercent}%
                                </span>
                              )}
                            </td>
                            <td className="radb-td-name">
                              <strong>
                                {rider.activeDeliveries || 0} active ·{" "}
                                {rider.completedDeliveries || 0} done
                              </strong>
                              <span>
                                {rider.pendingPickups || 0} pickups ·{" "}
                                {rider.qcCompleted || 0} QC
                              </span>
                            </td>
                            <td className="radb-td-name">
                              <strong>{fmtINR(rider.monthlySalary)} / mo</strong>
                              <span>
                                Paid {fmtINR(rider.paidThisMonth)} ·{" "}
                                <span
                                  style={{
                                    color:
                                      Number(rider.estimatedMonthlyDue || 0) > 0
                                        ? "#be123c"
                                        : "#15803d",
                                    fontWeight: 700,
                                  }}
                                >
                                  Due {fmtINR(rider.estimatedMonthlyDue)}
                                </span>
                              </span>
                            </td>
                            <td>
                              <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                                <span
                                  className={`radb-status-pill ${
                                    rider.active ? "is-active" : "is-inactive"
                                  }`}
                                >
                                  {rider.active ? "Active" : "Inactive"}
                                </span>
                                <span style={{ fontSize: "0.7rem", color: rider.onDuty ? "#15803d" : "#766267", fontWeight: 700 }}>
                                  {rider.onDuty ? "● On Duty" : "○ Offline"}
                                </span>
                              </div>
                            </td>
                            <td>
                              <div className="radb-row-actions">
                                <button
                                  type="button"
                                  className="radb-mini-btn"
                                  onClick={() => setViewRider(rider)}
                                  title="View full rider details"
                                  aria-label={`View details for ${rider.fullName}`}
                                  style={{ color: "#6d1431", borderColor: "#eadfce" }}
                                >
                                  <Eye size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="radb-mini-btn is-gold"
                                  onClick={() => openPayoutModal(rider)}
                                >
                                  Pay
                                </button>
                                <button
                                  type="button"
                                  className="radb-mini-btn"
                                  onClick={() => openHikeModal(rider)}
                                  title="Award salary hike based on rating & attendance"
                                  style={{ color: "#15803d", borderColor: "#bbf7d0" }}
                                >
                                  <TrendingUp size={13} />
                                  <span>Hike</span>
                                </button>
                                <button
                                  type="button"
                                  className="radb-mini-btn"
                                  onClick={() => openHistoryModal(rider)}
                                  title="Payout history"
                                >
                                  <History size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="radb-mini-btn"
                                  onClick={() => openEditModal(rider)}
                                  disabled={busyId === rider.id}
                                  title="Edit rider"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  className={`radb-mini-btn ${
                                    rider.active ? "" : "is-primary"
                                  }`}
                                  onClick={() => handleToggleStatus(rider)}
                                  disabled={busyId === rider.id}
                                >
                                  {rider.active ? "Pause" : "Activate"}
                                </button>
                                <button
                                  type="button"
                                  className="radb-mini-btn is-danger"
                                  onClick={() => setDeleteTarget(rider)}
                                  disabled={busyId === rider.id}
                                  title="Delete rider"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <Pagination
                  page={pagination.page}
                  pageSize={pagination.pageSize}
                  totalItems={pagination.totalItems}
                  totalPages={pagination.totalPages}
                  onPageChange={pagination.setPage}
                  onPageSizeChange={pagination.setPageSize}
                  label="riders"
                />
              </>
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

            <form onSubmit={handleSubmit} noValidate>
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

            <form onSubmit={handleSubmitPayout} noValidate>
              <div className="radb-modal-body">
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

                <RiderPayoutDestinationCard
                  rider={payoutTarget}
                  paymentMethod={payoutForm.paymentMethod}
                />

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
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                        <strong
                          style={{
                            fontSize: "0.96rem",
                            color: "#15803d",
                            fontWeight: 800,
                          }}
                        >
                          {fmtINR(row.amount)}
                        </strong>
                        <button
                          type="button"
                          className="radb-btn-outline"
                          onClick={() => setSlipPayout(row)}
                          style={{ height: 30, padding: "0 9px", fontSize: "0.72rem", display: "inline-flex", alignItems: "center", gap: 4 }}
                        >
                          <FileText size={12} /> Slip
                        </button>
                      </div>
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

      {/* AWARD SALARY HIKE MODAL */}
      {hikeTarget && (
        <div
          className="radb-backdrop"
          onClick={() => !savingHike && setHikeTarget(null)}
        >
          <div
            className="radb-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="radb-modal-head">
              <h3>Award Salary Hike · {hikeTarget.fullName}</h3>
              <button
                type="button"
                className="radb-icon-close"
                onClick={() => setHikeTarget(null)}
                disabled={savingHike}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleApplyHike} noValidate>
              <div className="radb-modal-body">
                <div className="radb-note">
                  Rating:{" "}
                  <strong>
                    {hikeTarget.ratingCount > 0
                      ? `★ ${hikeTarget.averageRating} (${hikeTarget.ratingCount})`
                      : "No ratings"}
                  </strong>{" "}
                  · Attendance:{" "}
                  <strong>{hikeTarget.attendancePercent || 0}%</strong> (
                  {hikeTarget.fullDaysThisMonth || 0}F /{" "}
                  {hikeTarget.halfDaysThisMonth || 0}H /{" "}
                  {hikeTarget.absentDaysThisMonth || 0}A)
                  <br />
                  Tier: <strong>{hikeTarget.hikeTierLabel || "—"}</strong>
                </div>

                <div className="radb-row-2">
                  <div className="radb-field">
                    <label>Current Salary</label>
                    <input
                      type="text"
                      disabled
                      value={fmtINR(hikeTarget.monthlySalary)}
                    />
                  </div>
                  <div className="radb-field">
                    <label>Hike % (1–100)</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={hikePercent}
                      onChange={(e) => setHikePercent(e.target.value)}
                    />
                  </div>
                </div>

                <div
                  style={{
                    padding: "11px 14px",
                    borderRadius: 12,
                    background: "#ecfdf3",
                    border: "1px solid #bbf7d0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "0.86rem",
                    color: "#15803d",
                    fontWeight: 800,
                  }}
                >
                  <span>New Monthly Salary</span>
                  <span style={{ fontSize: "1.1rem" }}>
                    {fmtINR(
                      Number(hikeTarget.monthlySalary || 0) *
                        (1 + (Number(hikePercent) || 0) / 100),
                    )}
                  </span>
                </div>

                <div className="radb-field">
                  <label>Notes (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Top Performer Q4 bonus hike"
                    value={hikeNotes}
                    onChange={(e) => setHikeNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="radb-modal-foot">
                <button
                  type="button"
                  className="radb-btn-outline"
                  onClick={() => setHikeTarget(null)}
                  disabled={savingHike}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="radb-btn-primary"
                  disabled={savingHike}
                >
                  {savingHike ? "Awarding…" : "Award Salary Hike"}
                </button>
              </div>
            </form>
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
      {viewRider && (
        <RiderDetailsModal
          rider={viewRider}
          onClose={() => setViewRider(null)}
        />
      )}
      {slipPayout && (
        <SalarySlipModal
          payout={slipPayout}
          fetchBlob={fetchAdminSalarySlipBlob}
          onClose={() => setSlipPayout(null)}
        />
      )}
    </div>
  );
}
