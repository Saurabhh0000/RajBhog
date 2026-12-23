import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import PageLoader from "./PageLoader";
import { getErrorMessage } from "../utils/getErrorMessage";

export default function SalarySlipModal({ payout, fetchBlob, onClose }) {
  const [blobUrl, setBlobUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const onCloseRef = useRef(onClose);
  const fetchBlobRef = useRef(fetchBlob);

  useEffect(() => {
    onCloseRef.current = onClose;
    fetchBlobRef.current = fetchBlob;
  }, [onClose, fetchBlob]);

  const payoutId = payout?.id;

  useEffect(() => {
    if (!payoutId) return;
    let active = true;
    let createdUrl = "";

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onCloseRef.current?.();
    };
    window.addEventListener("keydown", onKey);

    fetchBlobRef.current(payoutId)
      .then((res) => {
        if (!active) return;
        const pdfBlob = new Blob([res.data], { type: "application/pdf" });
        createdUrl = URL.createObjectURL(pdfBlob);
        setBlobUrl(createdUrl);
        setError("");
      })
      .catch(async (err) => {
        if (!active) return;
        let msg = getErrorMessage(err, "Failed to load salary slip PDF.");
        if (err?.response?.data instanceof Blob) {
          try {
            const text = await err.response.data.text();
            const parsed = JSON.parse(text);
            if (parsed?.message) msg = parsed.message;
          } catch {
            // Keep default message
          }
        }
        setError(msg);
        toast.error(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [payoutId]);

  const slipNo = `SLIP-${String(payout?.id || 0).padStart(5, "0")}`;

  const handleDownload = () => {
    if (!blobUrl) return;
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = `Salary-${slipNo}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return createPortal(
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Salary slip ${slipNo}`}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1500,
        background: "rgba(18, 4, 10, 0.72)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 920,
          height: "90vh",
          borderRadius: 20,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          background: "#ffffff",
          border: "1px solid rgba(212, 150, 26, 0.35)",
          boxShadow: "0 32px 72px -18px rgba(10, 2, 6, 0.65)",
          fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Solid Royal Maroon Branded Header */}
        <div
          style={{
            flexShrink: 0,
            padding: "14px 20px",
            background: "linear-gradient(135deg, #4c0d21 0%, #6d1431 100%)",
            borderBottom: "3px solid #d4961a",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "rgba(253, 230, 138, 0.16)",
                border: "1px solid rgba(253, 230, 138, 0.38)",
                color: "#fde68a",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <FileText size={19} />
            </span>
            <div style={{ minWidth: 0 }}>
              <h3
                style={{
                  margin: 0,
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: "1.45rem",
                  fontWeight: 700,
                  lineHeight: 1.15,
                  color: "#ffffff",
                  letterSpacing: "0.01em",
                }}
              >
                Salary Slip · <span style={{ color: "#fde68a" }}>{slipNo}</span>
              </h3>
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  color: "rgba(255, 255, 255, 0.82)",
                }}
              >
                {payout?.periodLabel || "Current Period"} · {payout?.payoutType || "SALARY"} ·{" "}
                {String(payout?.paymentMethod || "").replace(/_/g, " ")}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {blobUrl && (
              <>
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    height: 36,
                    padding: "0 14px",
                    borderRadius: 999,
                    border: "1px solid rgba(255, 255, 255, 0.36)",
                    background: "rgba(255, 255, 255, 0.14)",
                    color: "#ffffff",
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: "0.78rem",
                    fontWeight: 700,
                  }}
                >
                  <ExternalLink size={14} />
                  <span>Open</span>
                </a>
                <button
                  type="button"
                  onClick={handleDownload}
                  style={{
                    height: 36,
                    padding: "0 16px",
                    borderRadius: 999,
                    border: "1px solid #f4c430",
                    background: "linear-gradient(135deg, #f4c430 0%, #d4961a 100%)",
                    color: "#1e0d12",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: "0.78rem",
                    fontWeight: 800,
                    boxShadow: "0 6px 16px -6px rgba(212, 150, 26, 0.6)",
                  }}
                >
                  <Download size={14} />
                  <span>Download PDF</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close salary slip"
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                border: "1px solid rgba(255, 255, 255, 0.28)",
                background: "rgba(255, 255, 255, 0.12)",
                color: "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Crisp PDF Preview Body */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            background: "#fcf8f2",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          {loading ? (
            <PageLoader message="Generating salary slip PDF…" />
          ) : error ? (
            <div
              style={{
                margin: 24,
                padding: "16px 20px",
                borderRadius: 14,
                background: "#fff1f2",
                border: "1px solid #fecdd3",
                color: "#9f1239",
                fontWeight: 600,
                textAlign: "center",
              }}
            >
              {error}
            </div>
          ) : (
            <iframe
              src={`${blobUrl}#toolbar=1&navpanes=0&view=FitH`}
              title={`Salary Slip ${slipNo}`}
              style={{
                width: "100%",
                height: "100%",
                border: "none",
                background: "#323639",
              }}
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
