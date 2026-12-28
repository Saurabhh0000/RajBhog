import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  exportRiderAttendanceCsv,
  exportRiderAttendancePdf,
  fetchAdminRiderAttendance,
  fetchDeliveryBoys,
  markAdminRiderAttendance,
} from "../api/admin/adminDeliveryApi";
import AdminSelect from "../components/AdminSelect";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/AdminDeliveryBoys.css";

const STATUS_OPTIONS = [
  { value: "FULL_DAY", label: "Full Day (≥7.5h)", dot: "green" },
  { value: "HALF_DAY", label: "Half Day (4h–7.5h)", dot: "amber" },
  { value: "ABSENT", label: "Absent (<4h)", dot: "rose" },
  { value: "LEAVE", label: "Leave", dot: "violet" },
];

function displayShiftStatus(status = "") {
  const s = String(status).toUpperCase();
  if (s === "FULL_DAY" || s === "PRESENT") {
    return { cls: "is-present", label: "Full Day" };
  }
  if (s === "HALF_DAY") return { cls: "is-half_day", label: "Half Day" };
  if (s === "LEAVE") return { cls: "is-leave", label: "Leave" };
  return { cls: "is-absent", label: "Absent" };
}

function currentMonthValue() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

function fmtTime(val) {
  if (!val) return "—";
  const str = String(val).trim();
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(str);
  const d = new Date(hasZone ? str : `${str}Z`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function fmtDuration(mins) {
  if (mins == null) return "—";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function AdminRiderAttendance() {
  const [rows, setRows] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [month, setMonth] = useState(currentMonthValue());
  const [riderFilter, setRiderFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState("");
  const [form, setForm] = useState({
    deliveryBoyId: "",
    date: todayIso(),
    status: "FULL_DAY",
    notes: "",
  });

  const loadData = useCallback(
    (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const params = {};
      if (month) params.month = month;
      if (riderFilter && riderFilter !== "ALL") params.deliveryBoyId = riderFilter;
      Promise.all([fetchAdminRiderAttendance(params), fetchDeliveryBoys()])
        .then(([attRes, ridersRes]) => {
          setRows(Array.isArray(attRes.data) ? attRes.data : []);
          setRiders(Array.isArray(ridersRes.data) ? ridersRes.data : []);
        })
        .catch((err) =>
          toast.error(getErrorMessage(err, "Failed to load attendance")),
        )
        .finally(() => {
          setLoading(false);
          setRefreshing(false);
        });
    },
    [month, riderFilter],
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  useLiveUpdates(["ATTENDANCE_UPDATED", "RIDER_UPDATED"], () => {
    const params = {};
    if (month) params.month = month;
    if (riderFilter && riderFilter !== "ALL") params.deliveryBoyId = riderFilter;
    fetchAdminRiderAttendance(params)
      .then((res) => setRows(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  });

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return rows.filter((r) => {
      if (!q) return true;
      return (
        String(r.deliveryBoyName || "").toLowerCase().includes(q) ||
        String(r.deliveryBoyEmail || "").toLowerCase().includes(q) ||
        String(r.status || "").toLowerCase().includes(q) ||
        String(r.attendanceDate || "").includes(q)
      );
    });
  }, [rows, debouncedSearch]);

  const pagination = usePagination(filtered, 6);

  const stats = useMemo(() => {
    const today = todayIso();
    const presentToday = rows.filter(
      (r) =>
        r.attendanceDate === today &&
        (r.status === "FULL_DAY" || r.status === "PRESENT"),
    ).length;
    const totalPresent = rows.filter(
      (r) => r.status === "FULL_DAY" || r.status === "PRESENT",
    ).length;
    const halfDay = rows.filter((r) => r.status === "HALF_DAY").length;
    const absentLeave = rows.filter(
      (r) => r.status === "ABSENT" || r.status === "LEAVE",
    ).length;
    return { presentToday, totalPresent, halfDay, absentLeave };
  }, [rows]);

  const riderFilterOptions = [
    { value: "ALL", label: "All Riders" },
    ...riders.map((r) => ({ value: String(r.id), label: r.fullName })),
  ];

  const riderModalOptions = riders.map((r) => ({
    value: String(r.id),
    label: `${r.fullName} (${r.email})`,
  }));

  const openMarkModal = (row = null) => {
    if (row) {
      setForm({
        deliveryBoyId: String(row.deliveryBoyId),
        date: row.attendanceDate || todayIso(),
        status: row.status === "PRESENT" ? "FULL_DAY" : row.status || "FULL_DAY",
        notes: row.notes || "",
      });
    } else {
      setForm({
        deliveryBoyId: riders[0] ? String(riders[0].id) : "",
        date: todayIso(),
        status: "FULL_DAY",
        notes: "",
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.deliveryBoyId) {
      toast.error("Please select a delivery partner");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date || "")) {
      toast.error("Please choose a valid attendance date");
      return;
    }
    if (!form.status) {
      toast.error("Please select an attendance status");
      return;
    }
    if (form.notes.trim().length > 300) {
      toast.error("Notes cannot exceed 300 characters");
      return;
    }
    setSaving(true);
    try {
      await markAdminRiderAttendance(Number(form.deliveryBoyId), {
        date: form.date,
        status: form.status,
        notes: form.notes.trim(),
      });
      toast.success("Attendance updated!");
      setModalOpen(false);
      loadData(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to save attendance"));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async (format) => {
    try {
      setExporting(format);
      const params = {};
      if (month) params.month = month;
      if (riderFilter && riderFilter !== "ALL") params.deliveryBoyId = riderFilter;
      const res =
        format === "pdf"
          ? await exportRiderAttendancePdf(params)
          : await exportRiderAttendanceCsv(params);
      const blob = new Blob([res.data], {
        type: format === "pdf" ? "application/pdf" : "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const riderTag =
        riderFilter && riderFilter !== "ALL" ? `rider_${riderFilter}` : "all_riders";
      a.download = `rajbhog_attendance_${riderTag}_${month || "all"}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${format.toUpperCase()} attendance report`);
    } catch (err) {
      toast.error(getErrorMessage(err, `Failed to export ${format.toUpperCase()}`));
    } finally {
      setExporting("");
    }
  };

  return (
    <div className="radb-page">
      <div className="radb-container">
        <header className="radb-hero">
          <div>
            <span className="radb-eyebrow">
              <Sparkles size={11} />
              <span>Delivery Boys · Attendance</span>
            </span>
            <h1 className="radb-title">
              Rider <em>Attendance</em>
            </h1>
            <p className="radb-sub">
              Track daily check-ins, check-outs, working hours, and mark
              attendance manually when needed.
            </p>
          </div>
          <div className="radb-hero-actions">
            <button
              type="button"
              className="radb-btn-ghost"
              onClick={() => handleExport("csv")}
              disabled={loading || Boolean(exporting)}
              title="Download CSV attendance report for current filter"
            >
              <Download size={14} />
              <span>{exporting === "csv" ? "Exporting…" : "Export CSV"}</span>
            </button>
            <button
              type="button"
              className="radb-btn-ghost"
              onClick={() => handleExport("pdf")}
              disabled={loading || Boolean(exporting)}
              title="Download PDF attendance report for current filter"
            >
              <FileText size={14} />
              <span>{exporting === "pdf" ? "Exporting…" : "Export PDF"}</span>
            </button>
            <button
              type="button"
              className="radb-btn-ghost"
              onClick={() => loadData(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw size={14} className={refreshing ? "radb-spin" : ""} />
              <span>{refreshing ? "Syncing…" : "Refresh"}</span>
            </button>
            <button
              type="button"
              className="radb-btn-gold"
              onClick={() => openMarkModal()}
              disabled={riders.length === 0}
            >
              <Plus size={15} />
              <span>Mark Attendance</span>
            </button>
          </div>
        </header>

        {loading ? (
          <PageLoader message="Loading attendance records…" />
        ) : (
          <>
            <section className="radb-kpi-grid">
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-green">
                  <UserCheck size={19} />
                </span>
                <div>
                  <strong>{stats.presentToday}</strong>
                  <span>Present Today</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-maroon">
                  <CheckCircle2 size={19} />
                </span>
                <div>
                  <strong>{stats.totalPresent}</strong>
                  <span>Present (Month)</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-amber">
                  <Clock size={19} />
                </span>
                <div>
                  <strong>{stats.halfDay}</strong>
                  <span>Half Days</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-violet">
                  <XCircle size={19} />
                </span>
                <div>
                  <strong>{stats.absentLeave}</strong>
                  <span>Absent / Leave</span>
                </div>
              </div>
            </section>

            <section className="radb-toolbar">
              <div className="radb-search">
                <Search size={15} className="radb-search-ico" />
                <input
                  type="text"
                  placeholder="Search rider, email, date, or status…"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    pagination.setPage(1);
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <input
                  type="month"
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value);
                    pagination.setPage(1);
                  }}
                  style={{
                    height: 40,
                    padding: "0 12px",
                    borderRadius: 12,
                    border: "1px solid #eadfce",
                    background: "#fcf8f2",
                    fontFamily: "inherit",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    outline: "none",
                  }}
                />
                <AdminSelect
                  icon={Users}
                  value={riderFilter}
                  options={riderFilterOptions}
                  minWidth={170}
                  ariaLabel="Filter by rider"
                  onChange={(val) => {
                    setRiderFilter(val);
                    pagination.setPage(1);
                  }}
                />
              </div>
            </section>

            {filtered.length === 0 ? (
              <div className="radb-empty">
                <span className="radb-empty-ico">
                  <CalendarCheck size={24} />
                </span>
                <h3>No attendance records yet</h3>
                <p>
                  Records appear live when riders tap Check In, or you can mark
                  attendance manually above.
                </p>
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
                          <th>Date</th>
                          <th>Delivery Boy</th>
                          <th>Check In</th>
                          <th>Check Out</th>
                          <th>Hours</th>
                          <th>Status</th>
                          <th>Notes / Marked By</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagination.paginatedItems.map((r, idx) => {
                          const st = displayShiftStatus(r.status);
                          const pct = Math.min(
                            100,
                            Math.round((Number(r.workedMinutes || 0) / 480) * 100),
                          );
                          return (
                            <tr key={r.id}>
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
                                  RB-RIDER-{String(r.deliveryBoyId || 0).padStart(3, "0")}
                                </span>
                              </td>
                              <td>
                                <strong>{r.attendanceDate}</strong>
                              </td>
                              <td className="radb-td-name">
                                <strong>{r.deliveryBoyName}</strong>
                                <span>{r.deliveryBoyPhone || r.deliveryBoyEmail}</span>
                              </td>
                              <td>{fmtTime(r.checkInAt)}</td>
                              <td>{fmtTime(r.checkOutAt)}</td>
                              <td>
                                <div style={{ minWidth: 108 }}>
                                  <strong style={{ fontSize: "0.78rem" }}>
                                    {fmtDuration(r.workedMinutes)} / 8h
                                  </strong>
                                  <div
                                    style={{
                                      marginTop: 4,
                                      height: 6,
                                      borderRadius: 999,
                                      background: "#f2e8da",
                                      overflow: "hidden",
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: `${pct}%`,
                                        height: "100%",
                                        background:
                                          pct >= 93
                                            ? "#16a34a"
                                            : pct >= 50
                                              ? "#d97706"
                                              : "#be123c",
                                      }}
                                    />
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className={`radb-att-badge ${st.cls}`}>
                                  {st.label}
                                </span>
                              </td>
                              <td className="radb-td-name">
                                <span>{r.notes || "—"}</span>
                                <span>By: {r.markedBy || "—"}</span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="radb-mini-btn"
                                  onClick={() => openMarkModal(r)}
                                >
                                  Edit
                                </button>
                              </td>
                            </tr>
                          );
                        })}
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
                  label="records"
                />
              </>
            )}
          </>
        )}
      </div>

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
              <h3>Mark Attendance</h3>
              <button
                type="button"
                className="radb-icon-close"
                onClick={() => setModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave} noValidate>
              <div className="radb-modal-body">
                <div className="radb-field">
                  <label>Delivery Boy</label>
                  <AdminSelect
                    value={form.deliveryBoyId}
                    options={riderModalOptions}
                    fullWidth
                    ariaLabel="Select delivery boy"
                    onChange={(val) =>
                      setForm((f) => ({ ...f, deliveryBoyId: val }))
                    }
                  />
                </div>
                <div className="radb-row-2">
                  <div className="radb-field">
                    <label>Date</label>
                    <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, date: e.target.value }))
                      }
                    />
                  </div>
                  <div className="radb-field">
                    <label>Status</label>
                    <AdminSelect
                      value={form.status}
                      options={STATUS_OPTIONS}
                      fullWidth
                      ariaLabel="Select attendance status"
                      onChange={(val) =>
                        setForm((f) => ({ ...f, status: val }))
                      }
                    />
                  </div>
                </div>
                <div className="radb-field">
                  <label>Notes (optional)</label>
                  <input
                    type="text"
                    placeholder="Reason for leave/half day…"
                    value={form.notes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, notes: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="radb-modal-foot">
                <button
                  type="button"
                  className="radb-btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="radb-btn-primary"
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save Attendance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
