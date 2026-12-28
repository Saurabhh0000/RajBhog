import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  FileText,
  IndianRupee,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  approveMonthEndPayroll,
  fetchAdminSalarySlipBlob,
  fetchAllDeliveryPayouts,
  fetchDeliveryBoys,
  fetchMonthEndPayrollStatus,
  recordRiderPayout,
} from "../api/admin/adminDeliveryApi";
import AdminSelect from "../components/AdminSelect";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import RiderPayoutDestinationCard from "../components/RiderPayoutDestinationCard";
import SalarySlipModal from "../components/SalarySlipModal";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/AdminDeliveryBoys.css";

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

export default function AdminRiderPayouts() {
  const [payouts, setPayouts] = useState([]);
  const [riders, setRiders] = useState([]);
  const [monthEndStatus, setMonthEndStatus] = useState(null);
  const [approvingMonthEnd, setApprovingMonthEnd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [slipPayout, setSlipPayout] = useState(null);
  const [form, setForm] = useState({
    deliveryBoyId: "",
    amount: "",
    payoutType: "SALARY",
    paymentMethod: "UPI",
    periodLabel: currentMonthLabel(),
    transactionRef: "",
    notes: "",
  });

  const loadData = useCallback((isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    Promise.all([
      fetchAllDeliveryPayouts(),
      fetchDeliveryBoys(),
      fetchMonthEndPayrollStatus().catch(() => ({ data: null })),
    ])
      .then(([pRes, rRes, mRes]) => {
        setPayouts(Array.isArray(pRes.data) ? pRes.data : []);
        setRiders(Array.isArray(rRes.data) ? rRes.data : []);
        setMonthEndStatus(mRes?.data || null);
      })
      .catch((err) =>
        toast.error(getErrorMessage(err, "Failed to load payouts")),
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  useLiveUpdates(["PAYOUT_CREDITED", "RIDER_UPDATED", "PAYROLL_STATUS_UPDATED"], () => {
    Promise.all([
      fetchAllDeliveryPayouts(),
      fetchDeliveryBoys(),
      fetchMonthEndPayrollStatus().catch(() => ({ data: null })),
    ])
      .then(([pRes, rRes, mRes]) => {
        setPayouts(Array.isArray(pRes.data) ? pRes.data : []);
        setRiders(Array.isArray(rRes.data) ? rRes.data : []);
        setMonthEndStatus(mRes?.data || null);
      })
      .catch(() => {});
  });

  const handleApproveMonthEnd = async () => {
    try {
      setApprovingMonthEnd(true);
      const res = await approveMonthEndPayroll();
      setMonthEndStatus(res?.data || null);
      toast.success(
        res?.data?.status === "DISBURSED"
          ? "Month-end salaries disbursed via Bank Transfer with Salary Slips!"
          : `Approved! Salaries scheduled for automatic bank transfer on ${res?.data?.monthEndDate}.`,
      );
      loadData(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to approve month-end payroll"));
    } finally {
      setApprovingMonthEnd(false);
    }
  };

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return payouts.filter((p) => {
      if (typeFilter !== "ALL" && p.payoutType !== typeFilter) return false;
      if (!q) return true;
      return (
        String(p.deliveryBoyName || "").toLowerCase().includes(q) ||
        String(p.periodLabel || "").toLowerCase().includes(q) ||
        String(p.transactionRef || "").toLowerCase().includes(q) ||
        String(p.paymentMethod || "").toLowerCase().includes(q)
      );
    });
  }, [payouts, debouncedSearch, typeFilter]);

  const pagination = usePagination(filtered, 6);

  const stats = useMemo(() => {
    const totalPaid = payouts.reduce((s, p) => s + Number(p.amount || 0), 0);
    const totalDue = riders.reduce(
      (s, r) => s + Number(r.estimatedMonthlyDue || 0),
      0,
    );
    const monthlyPayroll = riders.reduce(
      (s, r) => s + Number(r.monthlySalary || 0),
      0,
    );
    return { totalPaid, totalDue, monthlyPayroll, txns: payouts.length };
  }, [payouts, riders]);

  const openModal = () => {
    const first = riders[0];
    setForm({
      deliveryBoyId: first ? String(first.id) : "",
      amount:
        first && Number(first.estimatedMonthlyDue || 0) > 0
          ? String(first.estimatedMonthlyDue)
          : "",
      payoutType: "SALARY",
      paymentMethod: first?.upiId ? "UPI" : "BANK_TRANSFER",
      periodLabel: currentMonthLabel(),
      transactionRef: "",
      notes: "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.deliveryBoyId) {
      toast.error("Please select a delivery partner");
      return;
    }
    if (!form.amount || Number.isNaN(Number(form.amount)) || Number(form.amount) <= 0) {
      toast.error("Enter a valid payout amount greater than ₹0");
      return;
    }
    if (!form.periodLabel.trim() || form.periodLabel.trim().length < 3) {
      toast.error("Enter a valid month / period label (e.g. December 2026)");
      return;
    }
    setSaving(true);
    try {
      await recordRiderPayout(Number(form.deliveryBoyId), {
        amount: Number(form.amount),
        payoutType: form.payoutType,
        paymentMethod: form.paymentMethod,
        periodLabel: form.periodLabel.trim() || currentMonthLabel(),
        transactionRef: form.transactionRef.trim(),
        notes: form.notes.trim(),
      });
      toast.success("Salary / incentive payout recorded!");
      setModalOpen(false);
      loadData(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to record payout"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="radb-page">
      <div className="radb-container">
        <header className="radb-hero">
          <div>
            <span className="radb-eyebrow">
              <Sparkles size={11} />
              <span>Delivery Boys · Payroll</span>
            </span>
            <h1 className="radb-title">
              Salary <em>&amp; Payouts</em>
            </h1>
            <p className="radb-sub">
              Complete table of rider salary payments, delivery incentives,
              bonuses, and fuel reimbursements.
            </p>
          </div>
          <div className="radb-hero-actions">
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
              onClick={openModal}
              disabled={riders.length === 0}
            >
              <Plus size={15} />
              <span>Record Payout</span>
            </button>
          </div>
        </header>

        {loading ? (
          <PageLoader message="Loading payroll ledger…" />
        ) : (
          <>
            {monthEndStatus && (
              <section
                style={{
                  marginBottom: 18,
                  padding: "14px 18px",
                  borderRadius: 16,
                  background:
                    monthEndStatus.status === "DISBURSED"
                      ? "rgba(21, 128, 61, 0.08)"
                      : monthEndStatus.status === "APPROVED_WAITING_MONTH_END"
                        ? "rgba(200, 143, 25, 0.1)"
                        : "rgba(139, 30, 63, 0.06)",
                  border:
                    monthEndStatus.status === "DISBURSED"
                      ? "1px solid rgba(21, 128, 61, 0.24)"
                      : monthEndStatus.status === "APPROVED_WAITING_MONTH_END"
                        ? "1px solid rgba(200, 143, 25, 0.35)"
                        : "1px solid rgba(139, 30, 63, 0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "0.86rem",
                      fontWeight: 800,
                      color: "#3d0919",
                    }}
                  >
                    Month-End Auto Bank Transfer ({monthEndStatus.periodLabel}) ·{" "}
                    {monthEndStatus.status === "DISBURSED"
                      ? "Disbursed"
                      : monthEndStatus.status === "APPROVED_WAITING_MONTH_END"
                        ? `Approved (Scheduled ${monthEndStatus.monthEndDate})`
                        : "On Hold (Awaiting Admin Approval)"}
                  </div>
                  <div
                    style={{
                      fontSize: "0.78rem",
                      color: "#6c575e",
                      marginTop: 3,
                    }}
                  >
                    {monthEndStatus.riderCount} active riders · Total{" "}
                    <strong>{fmtINR(monthEndStatus.totalAmount)}</strong> ·{" "}
                    {monthEndStatus.daysUntilMonthEnd <= 0
                      ? "Month-end day today"
                      : `${monthEndStatus.daysUntilMonthEnd} day(s) until month-end (${monthEndStatus.monthEndDate})`}
                  </div>
                </div>
                {monthEndStatus.status === "PENDING_APPROVAL" &&
                  monthEndStatus.riderCount > 0 && (
                    <button
                      type="button"
                      className="radb-btn-gold"
                      disabled={approvingMonthEnd}
                      onClick={handleApproveMonthEnd}
                    >
                      <CheckCircle2 size={15} />
                      <span>
                        {approvingMonthEnd
                          ? "Approving…"
                          : monthEndStatus.daysUntilMonthEnd <= 0
                            ? "Approve & Disburse Now"
                            : "Approve Month-End Auto-Transfer"}
                      </span>
                    </button>
                  )}
              </section>
            )}

            <section className="radb-kpi-grid">
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-maroon">
                  <Users size={19} />
                </span>
                <div>
                  <strong>{fmtINR(stats.monthlyPayroll)}</strong>
                  <span>Monthly Base Payroll</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-green">
                  <CheckCircle2 size={19} />
                </span>
                <div>
                  <strong>{fmtINR(stats.totalPaid)}</strong>
                  <span>Total Paid</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-amber">
                  <Wallet size={19} />
                </span>
                <div>
                  <strong>{fmtINR(stats.totalDue)}</strong>
                  <span>Est. Pending Due</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-violet">
                  <IndianRupee size={19} />
                </span>
                <div>
                  <strong>{stats.txns}</strong>
                  <span>Payout Transactions</span>
                </div>
              </div>
            </section>

            <section className="radb-toolbar">
              <div className="radb-search">
                <Search size={15} className="radb-search-ico" />
                <input
                  type="text"
                  placeholder="Search rider, month, reference, or method…"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    pagination.setPage(1);
                  }}
                />
              </div>

              <AdminSelect
                value={typeFilter}
                options={[{ value: "ALL", label: "All Types" }, ...PAYOUT_TYPE_OPTIONS]}
                minWidth={170}
                ariaLabel="Filter payout type"
                onChange={(val) => {
                  setTypeFilter(val);
                  pagination.setPage(1);
                }}
              />
            </section>

            {filtered.length === 0 ? (
              <div className="radb-empty">
                <span className="radb-empty-ico">
                  <Wallet size={24} />
                </span>
                <h3>No payout records yet</h3>
                <p>Click Record Payout above to log a rider salary or bonus.</p>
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
                          <th>Period</th>
                          <th>Type</th>
                          <th>Method</th>
                          <th>Reference</th>
                          <th>Notes</th>
                          <th style={{ textAlign: "right" }}>Amount</th>
                          <th style={{ textAlign: "right" }}>Slip</th>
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
                                RB-RIDER-{String(p.deliveryBoyId || 0).padStart(3, "0")}
                              </span>
                            </td>
                            <td>{fmtDate(p.paidAt)}</td>
                            <td className="radb-td-name">
                              <strong>{p.deliveryBoyName}</strong>
                              <span>By: {p.paidBy || "Admin"}</span>
                            </td>
                            <td>{p.periodLabel}</td>
                            <td>
                              <span className="radb-att-badge is-leave">
                                {p.payoutType}
                              </span>
                            </td>
                            <td>
                              {String(p.paymentMethod || "").replace(/_/g, " ")}
                            </td>
                            <td>{p.transactionRef || "—"}</td>
                            <td>{p.notes || "—"}</td>
                            <td style={{ textAlign: "right", color: "#15803d", fontWeight: 800 }}>
                              {fmtINR(p.amount)}
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <button
                                type="button"
                                className="radb-btn-outline"
                                onClick={() => setSlipPayout(p)}
                                style={{ height: 30, padding: "0 10px", fontSize: "0.73rem", display: "inline-flex", alignItems: "center", gap: 4 }}
                              >
                                <FileText size={12} /> View Slip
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
              <h3>Record Rider Payout</h3>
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
                    options={riders.map((r) => ({
                      value: String(r.id),
                      label: `${r.fullName} (Due ${fmtINR(r.estimatedMonthlyDue)})`,
                    }))}
                    fullWidth
                    ariaLabel="Select rider"
                    onChange={(val) =>
                      setForm((f) => ({ ...f, deliveryBoyId: val }))
                    }
                  />
                </div>
                <div className="radb-row-2">
                  <div className="radb-field">
                    <label>Amount (₹)</label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={form.amount}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, amount: e.target.value }))
                      }
                    />
                  </div>
                  <div className="radb-field">
                    <label>Type</label>
                    <AdminSelect
                      value={form.payoutType}
                      options={PAYOUT_TYPE_OPTIONS}
                      fullWidth
                      ariaLabel="Select payout type"
                      onChange={(val) =>
                        setForm((f) => ({ ...f, payoutType: val }))
                      }
                    />
                  </div>
                </div>
                <div className="radb-row-2">
                  <div className="radb-field">
                    <label>Method</label>
                    <AdminSelect
                      value={form.paymentMethod}
                      options={PAYOUT_METHOD_OPTIONS}
                      fullWidth
                      ariaLabel="Select payment method"
                      onChange={(val) =>
                        setForm((f) => ({ ...f, paymentMethod: val }))
                      }
                    />
                  </div>
                  <div className="radb-field">
                    <label>Month / Period</label>
                    <input
                      type="text"
                      required
                      value={form.periodLabel}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, periodLabel: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <RiderPayoutDestinationCard
                  rider={riders.find((r) => String(r.id) === String(form.deliveryBoyId))}
                  paymentMethod={form.paymentMethod}
                />
                <div className="radb-field">
                  <label>Transaction Ref (optional)</label>
                  <input
                    type="text"
                    placeholder="UTR / Cash voucher no."
                    value={form.transactionRef}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, transactionRef: e.target.value }))
                    }
                  />
                </div>
                <div className="radb-field">
                  <label>Notes (optional)</label>
                  <input
                    type="text"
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
                  {saving ? "Recording…" : "Record Payout"}
                </button>
              </div>
            </form>
          </div>
        </div>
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
