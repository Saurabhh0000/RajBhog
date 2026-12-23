import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  IndianRupee,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Truck,
  Wallet,
} from "lucide-react";
import { fetchRiderEarnings } from "../api/delivery/deliveryApi";
import PageLoader from "../components/PageLoader";
import { getErrorMessage } from "../utils/getErrorMessage";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/DeliveryDashboard.css";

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
                      Payout Ledger
                    </h2>
                    <p style={{ fontSize: "0.78rem", color: "#766267" }}>
                      {payouts.length}{" "}
                      {payouts.length === 1 ? "transaction" : "transactions"}{" "}
                      recorded by store admin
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
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {payouts.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 10,
                        padding: "13px 15px",
                        borderRadius: 14,
                        background: "#fcf8f2",
                        border: "1px solid #efe4d5",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <strong style={{ fontSize: "0.9rem" }}>
                            {p.payoutType}
                          </strong>
                          <span className="rdb-badge tone-green">
                            {p.paymentMethod?.replace(/_/g, " ")}
                          </span>
                          <span style={{ fontSize: "0.74rem", color: "#766267", fontWeight: 700 }}>
                            {p.periodLabel}
                          </span>
                        </div>
                        <p style={{ fontSize: "0.74rem", color: "#766267", marginTop: 3 }}>
                          Paid {fmtDate(p.paidAt)}
                          {p.transactionRef ? ` · Ref: ${p.transactionRef}` : ""}
                          {p.notes ? ` · ${p.notes}` : ""}
                        </p>
                      </div>
                      <strong
                        style={{
                          fontSize: "1.12rem",
                          fontWeight: 800,
                          color: "#15803d",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        + {fmtINR(p.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
