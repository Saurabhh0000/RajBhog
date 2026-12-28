import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { Bike, Send, Star, Truck, X } from "lucide-react";
import { rateDeliveryPartner } from "../api/user/orderApi";
import { getErrorMessage } from "../utils/getErrorMessage";

const STAR_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

export default function DeliveryRatingModal({ order, onRated, onClose }) {
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!order) return;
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
  }, [order, submitting, onClose]);

  if (!order || !order.deliveryPartner) return null;

  const activeStar = hover || stars;
  const partner = order.deliveryPartner;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!stars || stars < 1 || stars > 5) {
      setError("Please tap a star rating (1 to 5) before submitting.");
      toast.error("Please tap a star rating (1 to 5)");
      return;
    }
    if (comment.trim().length > 500) {
      setError("Feedback note cannot exceed 500 characters.");
      toast.error("Feedback note cannot exceed 500 characters");
      return;
    }
    const trimmedComment = comment.trim();
    const optimisticOrder = {
      ...order,
      deliveryRating: stars,
      deliveryRatingComment: trimmedComment,
    };
    setError("");
    setSubmitting(true);
    toast.success(
      `Thank you for rating ${partner.fullName || "your delivery partner"}!`,
    );
    window.dispatchEvent(
      new CustomEvent("rb:delivery-rated", { detail: optimisticOrder }),
    );
    onRated?.(optimisticOrder);
    try {
      const res = await rateDeliveryPartner(
        order.orderNumber,
        stars,
        trimmedComment,
      );
      window.dispatchEvent(
        new CustomEvent("rb:delivery-rated", { detail: res.data }),
      );
    } catch (err) {
      window.dispatchEvent(
        new CustomEvent("rb:delivery-rated", { detail: order }),
      );
      const msg = getErrorMessage(err, "Could not submit delivery rating");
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
      aria-label={`Rate delivery partner for order ${order.orderNumber}`}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1500,
        background: "rgba(18, 4, 10, 0.68)",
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
          maxWidth: 480,
          borderRadius: 22,
          overflow: "hidden",
          background: "#ffffff",
          border: "1px solid rgba(212, 150, 26, 0.38)",
          boxShadow: "0 30px 70px -18px rgba(10, 2, 6, 0.6)",
          fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Royal Maroon Header */}
        <div
          style={{
            padding: "16px 20px",
            background: "linear-gradient(135deg, #4c0d21 0%, #6d1431 100%)",
            borderBottom: "3px solid #d4961a",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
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
              <Truck size={19} />
            </span>
            <div style={{ minWidth: 0 }}>
              <h3
                style={{
                  margin: 0,
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: "1.42rem",
                  fontWeight: 700,
                  lineHeight: 1.15,
                  color: "#ffffff",
                }}
              >
                Order Delivered! Rate Your Rider
              </h3>
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  color: "rgba(255, 255, 255, 0.82)",
                }}
              >
                Order #{order.orderNumber}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => !submitting && onClose?.()}
            disabled={submitting}
            aria-label="Close rating popup"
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
          {/* Rider Summary Card */}
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 14,
              background: "#fcf8f2",
              border: "1px solid #eadfce",
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: "linear-gradient(135deg, #f4c430 0%, #d4961a 100%)",
                color: "#2b0714",
                fontWeight: 900,
                fontSize: "1rem",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {(partner.fullName || "R").charAt(0).toUpperCase()}
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "0.94rem", fontWeight: 800, color: "#1e0d12" }}>
                {partner.fullName || "RAJBHOG Delivery Partner"}
              </div>
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "#766267",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  flexWrap: "wrap",
                  marginTop: 2,
                }}
              >
                <Bike size={12} color="#6d1431" />
                <span>
                  {[partner.vehicleType, partner.vehicleNumber]
                    .filter(Boolean)
                    .join(" · ") || "RAJBHOG Fleet"}
                </span>
                {partner.ratingCount > 0 && (
                  <span>· ★ {partner.averageRating} ({partner.ratingCount})</span>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Star Rating */}
          <div
            style={{
              padding: "14px 12px",
              borderRadius: 14,
              background: "#fffaf2",
              border: `1px solid ${error ? "#be123c" : "#f1e3ce"}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "#766267",
              }}
            >
              How was your delivery?
            </span>

            <div style={{ display: "flex", gap: 8 }}>
              {[1, 2, 3, 4, 5].map((s) => {
                const filled = s <= activeStar;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setStars(s);
                      if (error) setError("");
                    }}
                    onMouseEnter={() => setHover(s)}
                    onMouseLeave={() => setHover(0)}
                    aria-label={`Rate ${s} star${s > 1 ? "s" : ""}`}
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 12,
                      border: filled ? "1.5px solid #d4961a" : "1px solid #e5d8c5",
                      background: filled ? "#fef5d8" : "#ffffff",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "transform 0.14s ease, background 0.14s ease",
                      transform: filled ? "scale(1.04)" : "scale(1)",
                    }}
                  >
                    <Star
                      size={24}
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
                fontSize: "0.78rem",
                fontWeight: 800,
                color: activeStar > 0 ? "#854d0e" : "#766267",
                background: activeStar > 0 ? "#fef3c7" : "#f5efe6",
                padding: "3px 12px",
                borderRadius: 999,
              }}
            >
              {activeStar > 0
                ? `${activeStar}/5 · ${STAR_LABELS[activeStar]}`
                : "Tap a star to rate"}
            </span>
          </div>

          {error && <span className="rb-field-error">{error}</span>}

          <div>
            <label
              htmlFor="drm-comment"
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.76rem",
                fontWeight: 700,
                color: "#4a3a3f",
                marginBottom: 6,
              }}
            >
              <span>Feedback Note (Optional)</span>
              <span style={{ color: "#766267" }}>{comment.length}/500</span>
            </label>
            <textarea
              id="drm-comment"
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Polite, fast, careful with groceries…"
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
              paddingTop: 4,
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
              <span>{submitting ? "Submitting…" : "Submit Rating"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
