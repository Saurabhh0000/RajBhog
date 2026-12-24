import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  approveMonthEndPayroll,
  fetchMonthEndPayrollStatus,
} from "../api/admin/adminDeliveryApi";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import { getErrorMessage } from "../utils/getErrorMessage";

const ONE_HOUR_MS = 60 * 60 * 1000;
const REMINDER_KEY = "rb_payroll_reminded_at";

function fmtINR(val) {
  return `₹${Number(val || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function PayrollApprovalModal() {
  const role = localStorage.getItem("role");
  const isAdmin = role === "ADMIN";

  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [approving, setApproving] = useState(false);

  const checkAndShow = useCallback(
    async (forceOpen = false) => {
      if (!isAdmin) return;
      try {
        const res = await fetchMonthEndPayrollStatus();
        const payload = res?.data;
        if (!payload) return;
        setData(payload);

        if (!payload.requiresApproval) {
          setOpen(false);
          return;
        }

        if (forceOpen) {
          setOpen(true);
          return;
        }

        let lastReminded = 0;
        try {
          lastReminded = Number(localStorage.getItem(REMINDER_KEY) || "0");
        } catch {
          lastReminded = 0;
        }

        if (!lastReminded || Date.now() - lastReminded >= ONE_HOUR_MS) {
          setOpen(true);
        }
      } catch {
        // Non-blocking reminder fetch
      }
    },
    [isAdmin],
  );

  useEffect(() => {
    if (!isAdmin) return undefined;
    const t = setTimeout(() => checkAndShow(false), 1200);
    const interval = setInterval(() => checkAndShow(false), 60000);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, [checkAndShow, isAdmin]);

  useLiveUpdates(["PAYROLL_APPROVAL_REMINDER", "PAYROLL_STATUS_UPDATED"], (evt) => {
    if (!isAdmin) return;
    if (evt?.status === "DISBURSED" || evt?.status === "APPROVED_WAITING_MONTH_END") {
      setOpen(false);
      checkAndShow(false);
    } else {
      checkAndShow(true);
    }
  });

  const handleSnoozeOneHour = () => {
    try {
      localStorage.setItem(REMINDER_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    setOpen(false);
    toast("Payroll reminder snoozed for 1 hour. Payments remain on hold.", {
      icon: "⏳",
    });
  };

  const handleApprove = async () => {
    try {
      setApproving(true);
      const res = await approveMonthEndPayroll();
      const updated = res?.data;
      setData(updated || null);
      setOpen(false);
      try {
        localStorage.removeItem(REMINDER_KEY);
      } catch {
        // ignore
      }

      if (updated?.status === "DISBURSED") {
        toast.success(
          `Month-end salaries for ${updated.periodLabel} transferred via Bank Transfer with Salary Slips!`,
          { duration: 4500 },
        );
      } else {
        toast.success(
          `Approved! Rider salaries will auto-transfer via Bank Transfer on ${updated?.monthEndDate || "month-end"}.`,
          { duration: 4500 },
        );
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to approve month-end payroll"));
    } finally {
      setApproving(false);
    }
  };

  if (!isAdmin || !open || !data || !data.requiresApproval) {
    return null;
  }

  const pendingRiders = (data.riders || []).filter(
    (r) => !r.alreadyPaidThisMonth && Number(r.netPayout) > 0,
  );
  const daysText =
    data.daysUntilMonthEnd <= 0
      ? "Today is Month-End"
      : data.daysUntilMonthEnd === 1
        ? "1 day until Month-End"
        : `${data.daysUntilMonthEnd} days until Month-End`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rb-payroll-modal-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1500,
        background: "rgba(24, 5, 11, 0.65)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 18,
        fontFamily: '"Manrope", system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 640,
          background: "#fcf8f2",
          borderRadius: 22,
          overflow: "hidden",
          border: "1.5px solid rgba(200, 143, 25, 0.45)",
          boxShadow: "0 24px 60px rgba(24, 5, 11, 0.35)",
        }}
      >
        {/* Header */}
        <div
          style={{
            position: "relative",
            padding: "22px 24px 18px",
            background: "linear-gradient(135deg, #4a0d20 0%, #7a1836 60%, #5b1027 100%)",
            color: "#fcf8f2",
            borderBottom: "2px solid #c88f19",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 999,
              background: "rgba(244, 196, 48, 0.18)",
              color: "#f4c430",
              fontSize: "0.72rem",
              fontWeight: 800,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            <Clock size={12} />
            <span>On Hold · Approval Required · {daysText}</span>
          </div>

          <button
            type="button"
            onClick={handleSnoozeOneHour}
            aria-label="Remind me in 1 hour"
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              width: 32,
              height: 32,
              borderRadius: "999px",
              border: "1px solid rgba(255, 255, 255, 0.24)",
              background: "rgba(255, 255, 255, 0.12)",
              color: "#fcf8f2",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>

          <h2
            id="rb-payroll-modal-title"
            style={{
              margin: "0 0 6px",
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: "1.65rem",
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            Month-End Rider Salary Approval ({data.periodLabel})
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: "0.84rem",
              color: "rgba(252, 248, 242, 0.88)",
              lineHeight: 1.45,
            }}
          >
            Automatic Bank Transfers &amp; Salary Slips are currently{" "}
            <strong style={{ color: "#f4c430" }}>ON HOLD</strong>. Approve below
            to release payouts on month-end ({data.monthEndDate}).
          </p>
        </div>

        {/* Summary Strip */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 10,
            padding: "14px 20px",
            background: "#fffaf2",
            borderBottom: "1px solid rgba(139, 30, 63, 0.1)",
          }}
        >
          <div>
            <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#766267", textTransform: "uppercase" }}>
              Pending Riders
            </div>
            <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#3d0919" }}>
              {pendingRiders.length} Active Riders
            </div>
          </div>
          <div>
            <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#766267", textTransform: "uppercase" }}>
              Total Bank Transfer
            </div>
            <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#15803d", display: "flex", alignItems: "center", gap: 4 }}>
              <IndianRupee size={15} />
              <span>{fmtINR(data.totalAmount).replace("₹", "")}</span>
            </div>
          </div>
          <div>
            <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#766267", textTransform: "uppercase" }}>
              Scheduled Date
            </div>
            <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#3d0919", display: "flex", alignItems: "center", gap: 5 }}>
              <Calendar size={14} color="#8b1e3f" />
              <span>{data.monthEndDate}</span>
            </div>
          </div>
        </div>

        {/* Rider List */}
        <div style={{ padding: "16px 20px" }}>
          <div
            style={{
              maxHeight: 240,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 8,
              marginBottom: 16,
            }}
          >
            {pendingRiders.map((r) => (
              <div
                key={r.riderId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: "#ffffff",
                  border: "1px solid rgba(139, 30, 63, 0.12)",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "0.86rem", fontWeight: 800, color: "#2f0915" }}>
                    {r.fullName}{" "}
                    <span style={{ fontSize: "0.73rem", fontWeight: 700, color: "#766267" }}>
                      ({r.riderCode})
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: "0.74rem",
                      color: r.hasBankDetails ? "#15803d" : "#b45309",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                      marginTop: 2,
                      fontWeight: 600,
                    }}
                  >
                    {r.hasBankDetails ? (
                      <>
                        <Building2 size={12} />
                        <span>
                          {r.bankName || "Bank"} · A/C {r.bankAccountNumber} ({r.bankIfsc})
                        </span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={12} />
                        <span>Bank details missing on rider profile</span>
                      </>
                    )}
                  </div>
                  <div style={{ fontSize: "0.73rem", color: "#544247", marginTop: 4, lineHeight: 1.45 }}>
                    <div>
                      Base: <strong>{fmtINR(r.baseSalary)}</strong>
                      {r.annualHikeEligible && r.annualHikePercent > 0 && (
                        <span style={{ color: "#15803d", fontWeight: 700 }}>
                          {" "}
                          + 1-Yr Hike +{r.annualHikePercent}% (+{fmtINR(r.annualHikeAmount)})
                        </span>
                      )}
                      {" "}· Deliveries: {r.deliveriesThisMonth} (+{fmtINR(r.incentiveTotal)})
                    </div>
                    <div>
                      Attendance: <strong>{r.fullDays} Full</strong> ·{" "}
                      <strong>{r.halfDays} Half</strong> ·{" "}
                      <strong style={{ color: r.absentDays > 0 ? "#b91c1c" : "inherit" }}>
                        {r.absentDays} Absent
                      </strong>
                      {Number(r.attendanceDeduction) > 0 && (
                        <span style={{ color: "#b91c1c", fontWeight: 700 }}>
                          {" "}
                          (Cut -{fmtINR(r.attendanceDeduction)})
                        </span>
                      )}
                    </div>
                    <div>
                      Rating:{" "}
                      <strong>
                        ★ {Number(r.averageRating || 0).toFixed(1)}
                      </strong>{" "}
                      ({r.ratingCount || 0} reviews)
                      {Number(r.ratingBonus) > 0 && (
                        <span style={{ color: "#15803d", fontWeight: 700 }}>
                          {" "}
                          · +{fmtINR(r.ratingBonus)} ({r.ratingBonusLabel})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <strong style={{ fontSize: "0.95rem", color: "#4a0d20", flexShrink: 0 }}>
                  {fmtINR(r.netPayout)}
                </strong>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={approving}
              onClick={handleApprove}
              style={{
                flex: 1,
                minWidth: 220,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "12px 18px",
                borderRadius: 12,
                border: "none",
                background: "linear-gradient(135deg, #6d1431 0%, #8b1e3f 100%)",
                color: "#ffffff",
                fontSize: "0.86rem",
                fontWeight: 800,
                cursor: approving ? "wait" : "pointer",
              }}
            >
              {approving ? (
                <Loader2 size={16} className="radb-spin" />
              ) : (
                <ShieldCheck size={16} />
              )}
              <span>
                {approving
                  ? "Approving Payroll…"
                  : data.daysUntilMonthEnd <= 0
                    ? "Approve & Send Bank Transfers Now"
                    : "Approve Auto-Bank Transfer"}
              </span>
            </button>

            <button
              type="button"
              disabled={approving}
              onClick={handleSnoozeOneHour}
              style={{
                padding: "12px 16px",
                borderRadius: 12,
                border: "1px solid rgba(139, 30, 63, 0.22)",
                background: "#ffffff",
                color: "#6d1431",
                fontSize: "0.82rem",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <CheckCircle2 size={14} style={{ opacity: 0.6 }} />
              <span>Remind Me in 1 Hour</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
