import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  IndianRupee,
  RefreshCw,
  Sparkles,
  Star,
  TrendingUp,
  Truck,
  Wallet,
} from "lucide-react";
import {
  fetchRiderEarnings,
  fetchRiderSalarySlipBlob,
} from "../api/delivery/deliveryApi";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import SalarySlipModal from "../components/SalarySlipModal";
import { usePagination } from "../hooks/usePagination";
import { getErrorMessage } from "../utils/getErrorMessage";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/DeliveryDashboard.css";
import "../styles/AdminDeliveryBoys.css";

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

export default function DeliveryEarnings() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [slipPayout, setSlipPayout] = useState(null);

  const loadEarnings = useCallback((isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    fetchRiderEarnings()
      .then((res) => setData(res.data || null))
      .catch((err) =>
        toast.error(getErrorMessage(err, "Failed to load earnings")),
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    fetchRiderEarnings()
      .then((res) => {
        if (active) setData(res.data || null);
      })
      .catch((err) => {
        if (active) toast.error(getErrorMessage(err, "Failed to load earnings"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useLiveUpdates(["PAYOUT_CREDITED", "ORDER_STATUS"], () => {
    fetchRiderEarnings()
      .then((res) => setData(res.data || null))
      .catch(() => {});
  });

  const payouts = Array.isArray(data?.payouts) ? data.payouts : [];
  const pagination = usePagination(payouts, 6);

  return (
    <div className="rdb-page">
      <div className="rdb-container">
        <header className="rdb-hero">
          <div>
            <span className="rdb-eyebrow">
              <Sparkles size={11} />
              <span>Salary &amp; Incentives</span>
            </span>
            <h1 className="rdb-title">
              Earnings <em>&amp; Payouts</em>
            </h1>
            <p className="rdb-sub">
              Monthly base salary, per-delivery incentives, and payout history
              for <strong>{data?.currentPeriod || "this month"}</strong>.
            </p>
          </div>
          <div className="rdb-hero-right">
            <button
              type="button"
              className="rdb-btn-ghost"
              onClick={() => loadEarnings(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw
                size={14}
                className={refreshing ? "rdb-spin" : ""}
              />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
          </div>
        </header>

        {loading ? (
          <PageLoader message="Loading your earnings ledger…" />
        ) : (
          <>
            <section className="rdb-kpi-grid">
              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-amber">
                    <IndianRupee size={18} />
                  </span>
                </div>
                <strong>{fmtINR(data?.monthlySalary)}</strong>
                <span>Base Monthly Salary</span>
                <small>Fixed store pay</small>
              </div>

              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-sky">
                    <Truck size={18} />
                  </span>
                </div>
                <strong>{fmtINR(data?.estimatedIncentiveThisMonth)}</strong>
                <span>Delivery Incentives</span>
                <small>
                  {data?.deliveredThisMonth || 0} ×{" "}
                  {fmtINR(data?.perDeliveryIncentive)}
                </small>
              </div>

              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-violet">
                    <TrendingUp size={18} />
                  </span>
                </div>
                <strong>{fmtINR(data?.totalEarningsThisMonth)}</strong>
                <span>Total Earned</span>
                <small>{data?.currentPeriod}</small>
              </div>

              <div className="rdb-kpi">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-green">
                    <CheckCircle2 size={18} />
                  </span>
                </div>
                <strong>{fmtINR(data?.paidThisMonth)}</strong>
                <span>Paid This Month</span>
                <small>All time: {fmtINR(data?.totalPaidAllTime)}</small>
              </div>

              <div className="rdb-kpi is-cod">
                <div className="rdb-kpi-top">
                  <span className="rdb-kpi-ico tone-gold">
                    <Clock size={18} />
                  </span>
                </div>
                <strong>{fmtINR(data?.pendingThisMonth)}</strong>
                <span>Pending Balance</span>
                <small>Remaining for {data?.currentPeriod}</small>
              </div>
            </section>

            {/* PERFORMANCE & SALARY HIKE ELIGIBILITY */}
            <section className="rdb-card">
              <div className="rdb-card-head">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="rdb-kpi-ico tone-amber">
                    <Star size={18} />
                  </span>
                  <div>
                    <h2
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontSize: "1.45rem",
                        fontWeight: 700,
                      }}
                    >
                      Rating, Attendance &amp; Salary Hike Eligibility
                    </h2>
                    <p style={{ fontSize: "0.78rem", color: "#766267" }}>
                      Based on customer ratings and 8-hour shift attendance this
                      month
                    </p>
                  </div>
                </div>
                <span
                  className={`rdb-badge tone-${
                    Number(data?.recommendedHikePercent || 0) > 0
                      ? "green"
                      : "amber"
                  }`}
                >
                  {data?.hikeTierLabel || "No data yet"}
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: 10,
                }}
              >
                <div className="rdb-customer">
                  <span style={{ fontSize: "0.7rem", fontWeight: 800, color: "#766267", textTransform: "uppercase" }}>
                    Customer Rating
                  </span>
                  <strong style={{ fontSize: "1.35rem", color: "#b87b0e" }}>
                    {data?.ratingCount > 0 ? `★ ${data.averageRating} / 5` : "No ratings"}
                  </strong>
                  <span style={{ fontSize: "0.74rem", color: "#766267" }}>
                    {data?.ratingCount || 0} customer reviews
                  </span>
                </div>

                <div className="rdb-customer">
                  <span style={{ fontSize: "0.7rem", fontWeight: 800, color: "#766267", textTransform: "uppercase" }}>
                    Attendance Score
                  </span>
                  <strong style={{ fontSize: "1.35rem", color: "#15803d" }}>
                    {data?.attendancePercent || 0}%
                  </strong>
                  <span style={{ fontSize: "0.74rem", color: "#766267" }}>
                    {data?.fullDaysThisMonth || 0} full ·{" "}
                    {data?.halfDaysThisMonth || 0} half ·{" "}
                    {data?.absentDaysThisMonth || 0} absent
                  </span>
                </div>

                <div className="rdb-customer">
                  <span style={{ fontSize: "0.7rem", fontWeight: 800, color: "#766267", textTransform: "uppercase" }}>
                    Eligible Hike
                  </span>
                  <strong style={{ fontSize: "1.35rem", color: "#6d1431" }}>
                    +{data?.recommendedHikePercent || 0}%
                  </strong>
                  <span style={{ fontSize: "0.74rem", color: "#766267" }}>
                    ★4.5 &amp; 90% → +15% · ★4 &amp; 80% → +10% · ★3.5 &amp; 70% → +5%
                  </span>
                </div>
              </div>
            </section>

            {/* BANK / UPI ACCOUNT SUMMARY */}
            <section className="rdb-card">
              <div className="rdb-card-head">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="rdb-kpi-ico tone-amber">
                    <Building2 size={18} />
                  </span>
                  <div>
                    <h2
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontSize: "1.45rem",
                        fontWeight: 700,
                      }}
                    >
                      Payout Account Details
                    </h2>
                    <p style={{ fontSize: "0.78rem", color: "#766267" }}>
                      Where the store admin sends your salary and incentives
                    </p>
                  </div>
                </div>
                <Link
                  to="/delivery/settings"
                  className="rdb-icon-action"
                  style={{ minHeight: 34, padding: "0 13px" }}
                >
                  <span>Update</span>
                  <ArrowRight size={13} />
                </Link>
              </div>

              <div className="rdb-grid">
                <div className="rdb-customer">
                  <span style={{ fontSize: "0.7rem", fontWeight: 800, color: "#766267", textTransform: "uppercase" }}>
                    Bank Account
                  </span>
                  <strong style={{ fontSize: "0.9rem" }}>
                    {data?.bankName || "Not added yet"}
                  </strong>
                  <span style={{ fontSize: "0.78rem", color: "#4a3a3f" }}>
                    {data?.bankAccountHolder
                      ? `${data.bankAccountHolder} · `
                      : ""}
                    {data?.bankAccountNumber
                      ? `A/C ${data.bankAccountNumber}`
                      : "Add in Settings"}
                    {data?.bankIfsc ? ` · IFSC ${data.bankIfsc}` : ""}
                  </span>
                </div>

                <div className="rdb-customer">
                  <span style={{ fontSize: "0.7rem", fontWeight: 800, color: "#766267", textTransform: "uppercase" }}>
                    UPI ID
                  </span>
                  <strong style={{ fontSize: "0.9rem" }}>
                    {data?.upiId || "Not added yet"}
                  </strong>
                  <span style={{ fontSize: "0.78rem", color: "#4a3a3f" }}>
                    For instant incentive &amp; reimbursement transfers
                  </span>
                </div>
              </div>
            </section>

            {/* PAYOUT HISTORY */}
            <section className="rdb-card">
              <div className="rdb-card-head">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="rdb-kpi-ico tone-green">
                    <Wallet size={18} />
                  </span>
                  <div>
                    <h2
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontSize: "1.45rem",
                        fontWeight: 700,
                      }}
                    >
                      Payout Ledger &amp; Salary Slips
                    </h2>
                    <p style={{ fontSize: "0.78rem", color: "#766267" }}>
                      {payouts.length}{" "}
                      {payouts.length === 1 ? "transaction" : "transactions"}{" "}
                      recorded — tap <strong>View Slip</strong> to preview or download your PDF salary slip
                    </p>
                  </div>
                </div>
              </div>

              {payouts.length === 0 ? (
                <div className="rdb-empty" style={{ padding: "36px 16px" }}>
                  <span className="rdb-empty-ico">
                    <IndianRupee size={22} />
                  </span>
                  <h3>No payouts recorded yet</h3>
                  <p>
                    Salary and incentive transfers recorded by the store admin
                    will appear here automatically.
                  </p>
                </div>
              ) : (
                <>
                  <div className="radb-table-wrap">
                    <div className="radb-table-scroll">
                      <table className="radb-table">
                        <thead>
                          <tr>
                            <th style={{ width: 58 }}>S.No.</th>
                            <th>Slip No.</th>
                            <th>Date</th>
                            <th>Period</th>
                            <th>Type</th>
                            <th>Method</th>
                            <th>Reference</th>
                            <th>Notes</th>
                            <th style={{ textAlign: "right" }}>Amount</th>
                            <th style={{ textAlign: "right" }}>Salary Slip</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pagination.paginatedItems.map((p, idx) => (
                            <tr key={p.id}>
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
                                  SLIP-{String(p.id || 0).padStart(5, "0")}
                                </span>
                              </td>
                              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(p.paidAt)}</td>
                              <td style={{ whiteSpace: "nowrap", fontWeight: 700 }}>
                                {p.periodLabel || "—"}
                              </td>
                              <td>
                                <span className="rdb-badge tone-amber">
                                  {p.payoutType || "SALARY"}
                                </span>
                              </td>
                              <td style={{ whiteSpace: "nowrap" }}>
                                <span className="rdb-badge tone-green">
                                  {String(p.paymentMethod || "").replace(/_/g, " ") || "—"}
                                </span>
                              </td>
                              <td style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.78rem" }}>
                                {p.transactionRef || "—"}
                              </td>
                              <td>{p.notes || "—"}</td>
                              <td
                                style={{
                                  textAlign: "right",
                                  fontWeight: 800,
                                  color: "#15803d",
                                  whiteSpace: "nowrap",
                                  fontVariantNumeric: "tabular-nums",
                                }}
                              >
                                + {fmtINR(p.amount)}
                              </td>
                              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                <button
                                  type="button"
                                  className="rdb-icon-action"
                                  onClick={() => setSlipPayout(p)}
                                  style={{ minHeight: 32, padding: "0 12px" }}
                                >
                                  <FileText size={13} />
                                  <span>View Slip</span>
                                </button>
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
                    label="payouts"
                  />
                </>
              )}
            </section>
          </>
        )}
      </div>
      {slipPayout && (
        <SalarySlipModal
          payout={slipPayout}
          fetchBlob={fetchRiderSalarySlipBlob}
          onClose={() => setSlipPayout(null)}
        />
      )}
    </div>
  );
}
