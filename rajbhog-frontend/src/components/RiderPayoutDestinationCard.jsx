import toast from "react-hot-toast";
import { AlertCircle, Banknote, Building2, Copy, Smartphone } from "lucide-react";

function copyValue(label, value) {
  if (!value) return;
  navigator.clipboard?.writeText(String(value))
    .then(() => toast.success(`${label} copied`))
    .catch(() => toast.error("Could not copy"));
}

export default function RiderPayoutDestinationCard({ rider, paymentMethod }) {
  if (!rider) return null;

  const method = String(paymentMethod || "UPI").toUpperCase();

  const boxStyle = {
    padding: "12px 14px",
    borderRadius: 12,
    border: "1px solid #eadfce",
    background: "#fcf8f2",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    fontSize: "0.82rem",
    color: "#1e0d12",
  };

  const warnStyle = {
    display: "flex",
    alignItems: "center",
    gap: 7,
    padding: "8px 10px",
    borderRadius: 9,
    background: "#fff7ed",
    border: "1px solid #fed7aa",
    color: "#c2410c",
    fontSize: "0.78rem",
    fontWeight: 600,
  };

  const rowStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    padding: "6px 9px",
    borderRadius: 8,
    background: "#ffffff",
    border: "1px solid #efe4d5",
  };

  const copyBtnStyle = {
    border: "1px solid #e5d8c8",
    background: "#fcf8f2",
    color: "#6d1431",
    borderRadius: 7,
    padding: "4px 8px",
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    fontSize: "0.72rem",
    fontWeight: 700,
    cursor: "pointer",
    flexShrink: 0,
  };

  const headStyle = {
    display: "flex",
    alignItems: "center",
    gap: 7,
    fontSize: "0.72rem",
    fontWeight: 800,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: "#6d1431",
  };

  if (method === "UPI") {
    return (
      <div style={boxStyle}>
        <div style={headStyle}>
          <Smartphone size={14} />
          <span>Rider UPI Payment Details</span>
        </div>
        {rider.upiId ? (
          <div style={rowStyle}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "0.7rem", color: "#766267", fontWeight: 700 }}>UPI ID</div>
              <strong style={{ fontSize: "0.92rem", wordBreak: "break-all" }}>{rider.upiId}</strong>
            </div>
            <button
              type="button"
              style={copyBtnStyle}
              onClick={() => copyValue("UPI ID", rider.upiId)}
            >
              <Copy size={12} /> Copy
            </button>
          </div>
        ) : (
          <div style={warnStyle}>
            <AlertCircle size={14} style={{ flexShrink: 0 }} />
            <span>
              No UPI ID saved for {rider.fullName}. Ask the rider to add it in
              Settings → Salary Bank &amp; UPI Details, or pick another method.
            </span>
          </div>
        )}
      </div>
    );
  }

  if (method === "BANK_TRANSFER") {
    const hasBank = Boolean(rider.bankAccountNumber || rider.bankIfsc || rider.bankName);
    return (
      <div style={boxStyle}>
        <div style={headStyle}>
          <Building2 size={14} />
          <span>Rider Bank Transfer Details</span>
        </div>
        {hasBank ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={rowStyle}>
              <div>
                <div style={{ fontSize: "0.69rem", color: "#766267", fontWeight: 700 }}>
                  Account Holder / Bank
                </div>
                <strong style={{ fontSize: "0.86rem" }}>
                  {rider.bankAccountHolder || rider.fullName}
                  {rider.bankName ? ` · ${rider.bankName}` : ""}
                </strong>
              </div>
            </div>

            {rider.bankAccountNumber && (
              <div style={rowStyle}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "0.69rem", color: "#766267", fontWeight: 700 }}>
                    Account Number
                  </div>
                  <strong style={{ fontSize: "0.9rem", fontFamily: "ui-monospace, monospace" }}>
                    {rider.bankAccountNumber}
                  </strong>
                </div>
                <button
                  type="button"
                  style={copyBtnStyle}
                  onClick={() => copyValue("Account number", rider.bankAccountNumber)}
                >
                  <Copy size={12} /> Copy
                </button>
              </div>
            )}

            {rider.bankIfsc && (
              <div style={rowStyle}>
                <div>
                  <div style={{ fontSize: "0.69rem", color: "#766267", fontWeight: 700 }}>
                    IFSC Code
                  </div>
                  <strong style={{ fontSize: "0.88rem", fontFamily: "ui-monospace, monospace" }}>
                    {rider.bankIfsc}
                  </strong>
                </div>
                <button
                  type="button"
                  style={copyBtnStyle}
                  onClick={() => copyValue("IFSC code", rider.bankIfsc)}
                >
                  <Copy size={12} /> Copy
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={warnStyle}>
            <AlertCircle size={14} style={{ flexShrink: 0 }} />
            <span>
              No bank account details saved for {rider.fullName}. Ask the rider
              to add them in Settings → Salary Bank &amp; UPI Details.
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={boxStyle}>
      <div style={headStyle}>
        <Banknote size={14} />
        <span>Cash Payment</span>
      </div>
      <div style={{ fontSize: "0.8rem", color: "#5e494f" }}>
        Hand over cash directly to <strong>{rider.fullName}</strong>. A signed
        digital salary slip PDF will still be emailed and saved to their
        Earnings page.
      </div>
    </div>
  );
}
