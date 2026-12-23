import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  fetchRiderAttendance,
  riderCheckIn,
  riderCheckOut,
} from "../api/delivery/deliveryApi";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/DeliveryDashboard.css";
import "../styles/AdminDeliveryBoys.css";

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

function displayShiftStatus(status = "") {
  const s = String(status).toUpperCase();
  if (s === "FULL_DAY" || s === "PRESENT") {
    return { cls: "is-present", label: "Full Day" };
  }
  if (s === "HALF_DAY") return { cls: "is-half_day", label: "Half Day" };
  if (s === "LEAVE") return { cls: "is-leave", label: "Leave" };
  return { cls: "is-absent", label: "Absent" };
}

export default function DeliveryAttendance() {
  const { refreshProfile } = useOutletContext() || {};
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback((isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    fetchRiderAttendance()
      .then((res) => setRows(Array.isArray(res.data) ? res.data : []))
      .catch((err) =>
        toast.error(getErrorMessage(err, "Failed to load attendance")),
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  useLiveUpdates(["ATTENDANCE_UPDATED"], () => {
    fetchRiderAttendance()
      .then((res) => setRows(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  });

  const todayRecord = useMemo(
    () => rows.find((r) => r.attendanceDate === todayIso()) || null,
    [rows],
  );

  const isCheckedIn = Boolean(todayRecord?.checkInAt && !todayRecord?.checkOutAt);
  const isCheckedOut = Boolean(todayRecord?.checkInAt && todayRecord?.checkOutAt);

  const handleCheckIn = async () => {
    setBusy(true);
    try {
      await riderCheckIn();
      toast.success("Checked in! You are now On Duty.");
      loadData(true);
      refreshProfile?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to check in"));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckOut = async () => {
    setBusy(true);
    try {
      await riderCheckOut();
      toast.success("Checked out! Attendance saved.");
      loadData(true);
      refreshProfile?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to check out"));
    } finally {
      setBusy(false);
    }
  };

  const stats = useMemo(() => {
    const present = rows.filter(
      (r) => r.status === "FULL_DAY" || r.status === "PRESENT",
    ).length;
    const halfDay = rows.filter((r) => r.status === "HALF_DAY").length;
    const absentLeave = rows.filter(
      (r) => r.status === "ABSENT" || r.status === "LEAVE",
    ).length;
    const totalMinutes = rows.reduce(
      (sum, r) => sum + Number(r.workedMinutes || 0),
      0,
    );
    return { present, halfDay, absentLeave, totalMinutes };
  }, [rows]);

  const pagination = usePagination(rows, 6);

  return (
    <div className="rdb-page">
      <div className="rdb-container">
        <header className="rdb-hero">
          <div>
            <span className="rdb-eyebrow">
              <Sparkles size={11} />
              <span>Daily Shift Attendance</span>
            </span>
            <h1 className="rdb-title">
              My <em>Attendance</em>
            </h1>
            <p className="rdb-sub">
              {isCheckedIn
                ? `Checked in today at ${fmtTime(todayRecord.checkInAt)} · ${fmtDuration(
                    todayRecord.workedMinutes,
                  )} / 8h shift`
                : isCheckedOut
                  ? `Completed today · ${fmtDuration(todayRecord.workedMinutes)} (${
                      displayShiftStatus(todayRecord.status).label
                    })`
                  : "8-hour duty shift: ≥7.5h Full Day · 4–7.5h Half Day · <4h Absent"}
            </p>
          </div>
          <div className="rdb-hero-right">
            {!isCheckedIn ? (
              <button
                type="button"
                className="rdb-act-btn is-success"
                style={{ flex: "none", minHeight: 40, borderRadius: 999 }}
                disabled={busy}
                onClick={handleCheckIn}
              >
                <LogIn size={15} />
                <span>{busy ? "Marking…" : "Check In (Present)"}</span>
              </button>
            ) : (
              <button
                type="button"
                className="rdb-act-btn is-danger"
                style={{ flex: "none", minHeight: 40, borderRadius: 999 }}
                disabled={busy}
                onClick={handleCheckOut}
              >
                <LogOut size={15} />
                <span>{busy ? "Saving…" : "Check Out"}</span>
              </button>
            )}
            <button
              type="button"
              className="rdb-btn-ghost"
              onClick={() => loadData(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw size={14} className={refreshing ? "rdb-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {loading ? (
          <PageLoader message="Loading your attendance history…" />
        ) : (
          <>
            <section className="rdb-kpi-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-green">
                    <CheckCircle2 size={18} />
                  </span>
                </div>
                <strong>{stats.present}</strong>
                <span>Full Days</span>
                <small>≥ 7.5 hrs (8h shift)</small>
              </div>
              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-amber">
                    <Clock size={18} />
                  </span>
                </div>
                <strong>{stats.halfDay}</strong>
                <span>Half Days</span>
                <small>4h to 7h 29m</small>
              </div>
              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-violet">
                    <XCircle size={18} />
                  </span>
                </div>
                <strong>{stats.absentLeave}</strong>
                <span>Absent / Leave</span>
                <small>Under 4h or leave</small>
              </div>
              <div className="rdb-kpi is-cod">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-gold">
                    <CalendarCheck size={18} />
                  </span>
                </div>
                <strong>{fmtDuration(stats.totalMinutes)}</strong>
                <span>Total Hours</span>
                <small>Logged check-in to out</small>
              </div>
            </section>

            {rows.length === 0 ? (
              <div className="rdb-empty">
                <span className="rdb-empty-ico">
                  <CalendarCheck size={24} />
                </span>
                <h3>No attendance records yet</h3>
                <p>Tap Check In above to mark your first shift.</p>
              </div>
            ) : (
              <>
                <div className="radb-table-wrap">
                  <div className="radb-table-scroll">
                    <table className="radb-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Check In</th>
                          <th>Check Out</th>
                          <th>Hours</th>
                          <th>Status</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagination.paginatedItems.map((r) => {
                          const st = displayShiftStatus(r.status);
                          const pct = Math.min(
                            100,
                            Math.round((Number(r.workedMinutes || 0) / 480) * 100),
                          );
                          return (
                            <tr key={r.id}>
                              <td>
                                <strong>{r.attendanceDate}</strong>
                              </td>
                              <td>{fmtTime(r.checkInAt)}</td>
                              <td>{fmtTime(r.checkOutAt)}</td>
                              <td>
                                <div style={{ minWidth: 110 }}>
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
                              <td>{r.notes || "—"}</td>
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
                  label="days"
                />
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
