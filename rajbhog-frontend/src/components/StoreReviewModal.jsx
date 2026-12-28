import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { Heart, Send, Sparkles, Star, X } from "lucide-react";
import { submitStoreReview } from "../api/storeReviewApi";
import { getErrorMessage } from "../utils/getErrorMessage";

const STAR_LABELS = {
  1: "Needs Improvement",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Loved It!",
};

export default function StoreReviewModal({ onSubmitted, onClose }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape" && !submitting) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [submitting, onClose]);

  const activeStar = hover || rating;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!rating || rating < 1 || rating > 5) {
      setError("Please tap a star rating (1 to 5) before submitting.");
      toast.error("Please select a star rating for RAJBHOG");
      return;
    }
    if (comment.trim().length > 1000) {
      setError("Review comment cannot exceed 1000 characters.");
      toast.error("Review comment cannot exceed 1000 characters");
      return;
    }
    const trimmedComment = comment.trim();
    const optimisticReview = {
      id: `optimistic-${Date.now()}`,
      rating,
      comment: trimmedComment,
      createdAt: new Date().toISOString(),
      optimistic: true,
    };
    setError("");
    setSubmitting(true);
    toast.success("Thank you for reviewing RAJBHOG! Your feedback is now live.");
    window.dispatchEvent(
      new CustomEvent("rb:store-review-submitted", { detail: optimisticReview }),
    );
    onSubmitted?.(optimisticReview);
    try {
      const res = await submitStoreReview({
        rating,
        comment: trimmedComment,
      });
      window.dispatchEvent(
        new CustomEvent("rb:store-review-submitted", { detail: res.data }),
      );
    } catch (err) {
      window.dispatchEvent(
        new CustomEvent("rb:store-review-submitted", {
          detail: { rollbackId: optimisticReview.id },
        }),
      );
      const msg = getErrorMessage(err, "Unable to submit RAJBHOG review");
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      onClick={() => !submitting && onClose?.()}
      role="dialog"
      aria-modal="true"
      aria-label="Rate your experience with RAJBHOG"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1500,
        background: "rgba(18, 4, 10, 0.7)",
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
          maxWidth: 490,
          borderRadius: 22,
          overflow: "hidden",
          background: "#ffffff",
          border: "1px solid rgba(212, 150, 26, 0.4)",
          boxShadow: "0 32px 72px -18px rgba(10, 2, 6, 0.62)",
          fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Royal Maroon Header */}
        <div
          style={{
            padding: "18px 20px",
            background: "linear-gradient(135deg, #4c0d21 0%, #6d1431 100%)",
            borderBottom: "3px solid #d4961a",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <span
              style={{
                width: 42,
                height: 42,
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
              <Heart size={19} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: "0.66rem",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.1em",
                  color: "#fde68a",
                }}
              >
                <Sparkles size={11} />
                <span>First Delivery Complete</span>
              </div>
              <h3
                style={{
                  margin: "2px 0 0",
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: "1.48rem",
                  fontWeight: 700,
                  lineHeight: 1.15,
                  color: "#ffffff",
                }}
              >
                Rate Your <em style={{ color: "#fde68a" }}>RAJBHOG</em> Experience
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => !submitting && onClose?.()}
            disabled={submitting}
            aria-label="Close RAJBHOG review popup"
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: "1px solid rgba(255, 255, 255, 0.28)",
              background: "rgba(255, 255, 255, 0.12)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} noValidate style={{ padding: 20, display: "flex", flexDirection: "column", gap: 15 }}>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "#4a3a3f", lineHeight: 1.55, textAlign: "center" }}>
            Congratulations on your delivered order! How was shopping with{" "}
            <strong style={{ color: "#6d1431" }}>RAJBHOG</strong>? Share a quick
            one-time review — it helps local families trust our store.
          </p>

          <div
            style={{
              padding: "16px 12px",
              borderRadius: 16,
              background: "#fffaf2",
              border: `1px solid ${error ? "#be123c" : "#f1e3ce"}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", gap: 8 }}>
              {[1, 2, 3, 4, 5].map((s) => {
                const filled = s <= activeStar;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setRating(s);
                      if (error) setError("");
                    }}
                    onMouseEnter={() => setHover(s)}
                    onMouseLeave={() => setHover(0)}
                    aria-label={`Rate RAJBHOG ${s} star${s > 1 ? "s" : ""}`}
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 13,
                      border: filled ? "1.5px solid #d4961a" : "1px solid #e5d8c5",
                      background: filled ? "#fef5d8" : "#ffffff",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "transform 0.14s ease, background 0.14s ease",
                      transform: filled ? "scale(1.05)" : "scale(1)",
                    }}
                  >
                    <Star
                      size={25}
                      fill={filled ? "#f4c430" : "none"}
                      stroke={filled ? "#b87b0e" : "#b9a799"}
                      strokeWidth={1.7}
                    />
                  </button>
                );
              })}
            </div>

            <span
              style={{
                fontSize: "0.8rem",
                fontWeight: 800,
                color: activeStar > 0 ? "#854d0e" : "#766267",
                background: activeStar > 0 ? "#fef3c7" : "#f5efe6",
                padding: "4px 13px",
                borderRadius: 999,
              }}
            >
              {activeStar > 0
                ? `${activeStar}/5 · ${STAR_LABELS[activeStar]}`
                : "Tap a star to rate RAJBHOG"}
            </span>
          </div>

          {error && <span className="rb-field-error">{error}</span>}

          <div>
            <label
              htmlFor="srm-comment"
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.76rem",
                fontWeight: 700,
                color: "#4a3a3f",
                marginBottom: 6,
              }}
            >
              <span>Your Experience with RAJBHOG (Optional)</span>
              <span style={{ color: "#766267" }}>{comment.length}/1000</span>
            </label>
            <textarea
              id="srm-comment"
              rows={3}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Freshness, honest prices, fast doorstep delivery…"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 12,
                border: "1px solid #eadfce",
                background: "#fcf8f2",
                color: "#1e0d12",
                fontFamily: "inherit",
                fontSize: "0.84rem",
                outline: "none",
                resize: "vertical",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 10,
              paddingTop: 2,
            }}
          >
            <button
              type="button"
              onClick={() => !submitting && onClose?.()}
              disabled={submitting}
              style={{
                height: 40,
                padding: "0 16px",
                borderRadius: 999,
                border: "1px solid #eadfce",
                background: "#ffffff",
                color: "#5e494f",
                fontSize: "0.82rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Maybe Later
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                height: 40,
                padding: "0 20px",
                borderRadius: 999,
                border: "1px solid #d4961a",
                background: "linear-gradient(135deg, #4c0d21 0%, #6d1431 100%)",
                color: "#fde68a",
                fontSize: "0.82rem",
                fontWeight: 800,
                cursor: submitting ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                opacity: submitting ? 0.7 : 1,
              }}
            >
              <Send size={14} />
              <span>{submitting ? "Submitting…" : "Submit Review"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
