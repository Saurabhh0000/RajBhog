// src/pages/ReturnModal.jsx
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Check, RotateCcw, X } from "lucide-react";
import "../styles/UserPortal.css";

const RETURN_REASONS = [
  "Item damaged or defective",
  "Wrong item delivered",
  "Item not as described",
  "Poor quality product",
  "Changed my mind",
  "Other",
];

export default function ReturnModal({ orderNumber, onClose, onSubmit }) {
  const [selectedReason, setSelectedReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const isOther = selectedReason === "Other";
  const finalReason = isOther ? customReason.trim() : selectedReason;
  const canSubmit = finalReason.length > 0 && !submitting;

  const handleSubmit = async () => {
    if (!selectedReason) {
      setError("Please select a return reason before submitting.");
      return;
    }
    if (isOther && customReason.trim().length < 5) {
      setError("Please describe your reason in at least 5 characters.");
      return;
    }
    setError("");
    try {
      setSubmitting(true);
      await onSubmit(finalReason);
    } catch {
      /* Parent handler displays error toast */
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="rmd-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Request return for order ${orderNumber}`}
    >
      <div className="rmd-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rmd-head">
          <div className="rmd-head-left">
            <span className="rmd-head-ico">
              <RotateCcw size={18} />
            </span>
            <div>
              <h3>Request a Return</h3>
              <p>Order #{orderNumber}</p>
            </div>
          </div>
          <button
            type="button"
            className="rmd-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="rmd-body">
          <div className="rmd-notice">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Our team will review your return request within{" "}
              <strong>24–48 hours</strong> of submission.
            </span>
          </div>

          <div>
            <p className="rmd-label">
              <span>Select a Return Reason</span>
              <span style={{ color: "#be123c" }}>Required</span>
            </p>
            <div className="rmd-reason-list" role="radiogroup">
              {RETURN_REASONS.map((reason) => {
                const selected = selectedReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`rmd-reason-btn ${selected ? "is-selected" : ""}`}
                    onClick={() => {
                      setSelectedReason(reason);
                      if (reason !== "Other") setCustomReason("");
                      setError("");
                    }}
                  >
                    <span>{reason}</span>
                    {selected && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          </div>

          {isOther && (
            <div>
              <label className="rmd-label" htmlFor="rmd-return-custom">
                <span>Describe Your Reason</span>
                <span style={{ color: "#be123c" }}>Required</span>
              </label>
              <textarea
                id="rmd-return-custom"
                className={`rmd-textarea ${error && isOther ? "rb-input-invalid" : ""}`}
                placeholder="Tell us more about the issue with your order…"
                value={customReason}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  setError("");
                }}
                maxLength={400}
                rows={4}
              />
              <div className="rmd-char">{customReason.length} / 400</div>
            </div>
          )}

          {error && (
            <div className="rmd-error" role="alert">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="rmd-foot">
          <button type="button" className="rmd-btn-cancel" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="rmd-btn-submit"
            onClick={handleSubmit}
            disabled={!canSubmit}
          >
            <RotateCcw size={14} />
            {submitting ? "Submitting…" : "Submit Return"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
