// src/pages/CancelOrderModal.jsx
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Wallet, X, XCircle } from "lucide-react";
import "../styles/UserPortal.css";

export default function CancelOrderModal({
  order,
  onClose,
  onConfirm,
}) {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, submitting]);

  const orderNumber = order?.orderNumber;
  const status = order?.orderStatus;
  const finalAmount = Number(order?.finalAmount || 0);
  const isPaid = order?.paymentStatus === "PAID";
  const isConfirmed = status === "CONFIRMED";
  const cancelFee = isConfirmed ? +(finalAmount * 0.1).toFixed(2) : 0;
  const refundAmt = Math.max(finalAmount - cancelFee, 0);

  const handleConfirm = async () => {
    try {
      setSubmitting(true);
      await onConfirm(orderNumber);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="rmd-backdrop"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={`Cancel order ${orderNumber}`}
    >
      <div className="rmd-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rmd-head">
          <div className="rmd-head-left">
            <span className="rmd-head-ico">
              <AlertTriangle size={18} />
            </span>
            <div>
              <h3>Cancel Order?</h3>
              <p>Order #{orderNumber}</p>
            </div>
          </div>
          <button
            type="button"
            className="rmd-close"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="rmd-body">
          <p
            style={{
              margin: 0,
              fontSize: "0.9rem",
              color: "#4a3a3f",
              lineHeight: 1.55,
            }}
          >
            Are you sure you want to cancel this order? This action cannot be
            undone once confirmed.
          </p>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: 16,
              background: "#fcf8f2",
              border: "1px solid #eadfce",
              display: "flex",
              flexDirection: "column",
              gap: 8,
              fontSize: "0.86rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ color: "#766267" }}>Order Amount</span>
              <strong style={{ color: "#1e0d12" }}>
                ₹{finalAmount.toFixed(2)}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ color: "#766267" }}>Cancellation Fee</span>
              <strong style={{ color: cancelFee > 0 ? "#be123c" : "#15803d" }}>
                {cancelFee > 0 ? `− ₹${cancelFee.toFixed(2)} (10%)` : "FREE (₹0.00)"}
              </strong>
            </div>
            {isPaid && (
              <>
                <div style={{ height: 1, background: "#eadfce" }} />
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <span
                    style={{
                      color: "#15803d",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <Wallet size={14} /> Wallet Refund
                  </span>
                  <strong style={{ color: "#15803d" }}>
                    ₹{refundAmt.toFixed(2)}
                  </strong>
                </div>
              </>
            )}
          </div>

          {isConfirmed && (
            <div className="rmd-notice">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                Because this order has already been <strong>Confirmed</strong>,
                a <strong>10% cancellation fee</strong> applies.
              </span>
            </div>
          )}

          {isPaid && (
            <p
              style={{
                margin: 0,
                fontSize: "0.8rem",
                color: "#15803d",
                fontWeight: 600,
              }}
            >
              Your refund will be credited instantly to your RAJBHOG Wallet.
            </p>
          )}
        </div>

        <div className="rmd-foot">
          <button
            type="button"
            className="rmd-btn-cancel"
            disabled={submitting}
            onClick={onClose}
          >
            Keep Order
          </button>
          <button
            type="button"
            className="rmd-btn-submit"
            disabled={submitting}
            onClick={handleConfirm}
          >
            <XCircle size={15} />
            {submitting ? "Cancelling…" : "Yes, Cancel Order"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
