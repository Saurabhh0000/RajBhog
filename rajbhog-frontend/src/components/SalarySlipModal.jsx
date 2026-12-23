import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import PageLoader from "./PageLoader";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/AdminDeliveryBoys.css";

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
      className="radb-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Salary slip ${slipNo}`}
      style={{ zIndex: 1500 }}
    >
      <div
        className="radb-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 860,
          width: "96vw",
          height: "88vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          className="radb-modal-head"
          style={{ flexShrink: 0, flexWrap: "wrap", gap: 10 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <FileText size={18} color="#6d1431" style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <h3 style={{ margin: 0, fontSize: "1.15rem" }}>
                Salary Slip · {slipNo}
              </h3>
              <span style={{ fontSize: "0.75rem", color: "#766267", fontWeight: 600 }}>
                {payout?.periodLabel} · {payout?.payoutType} ·{" "}
                {String(payout?.paymentMethod || "").replace(/_/g, " ")}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {blobUrl && (
              <>
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="radb-btn-outline"
                  style={{ height: 34, padding: "0 12px", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.76rem" }}
                >
                  <ExternalLink size={13} />
                  <span>Open</span>
                </a>
                <button
                  type="button"
                  className="radb-btn-primary"
                  onClick={handleDownload}
                  style={{ height: 34, padding: "0 13px", fontSize: "0.76rem" }}
                >
                  <Download size={13} />
                  <span>Download PDF</span>
                </button>
              </>
            )}
            <button
              type="button"
              className="radb-icon-close"
              onClick={onClose}
              aria-label="Close salary slip"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            background: "#f5efe6",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          {loading ? (
            <PageLoader message="Generating salary slip PDF…" />
          ) : error ? (
            <div style={{ padding: 24, textAlign: "center", color: "#9f1239", fontWeight: 600 }}>
              {error}
            </div>
          ) : (
            <iframe
              src={blobUrl}
              title={`Salary Slip ${slipNo}`}
              style={{
                width: "100%",
                height: "100%",
                border: "none",
                background: "#ffffff",
              }}
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
