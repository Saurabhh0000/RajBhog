// src/pages/UserReviewModal.jsx
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, MessageSquare, Send, Star, X } from "lucide-react";
import "../styles/UserPortal.css";

const STAR_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

export default function UserReviewModal({ orderItemId, onClose, onSubmit }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeRating = hover || rating;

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

  const handleSubmit = async () => {
    if (!rating) {
      setError("Please select a star rating before submitting.");
      return;
    }
    setError("");
    try {
      setLoading(true);
      await onSubmit({ orderItemId, rating, comment });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="rmd-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Write a review"
    >
      <div className="rmd-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rmd-head">
          <div className="rmd-head-left">
            <span className="rmd-head-ico">
              <Star size={18} fill="#fde68a" strokeWidth={0} />
            </span>
            <div>
              <h3>Write a Review</h3>
              <p>Share your honest experience with RAJBHOG</p>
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
          <div className="rmd-stars-box">
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "#766267",
              }}
            >
              Rate this product
            </span>

            <div className="rmd-stars-row">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeRating;
                return (
                  <button
                    key={star}
                    type="button"
                    className={`rmd-star-btn ${filled ? "is-on" : ""}`}
                    onClick={() => {
                      setRating(star);
                      setError("");
                    }}
                    onMouseEnter={() => setHover(star)}
                    onMouseLeave={() => setHover(0)}
                    aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                  >
                    <Star
                      size={36}
                      fill={filled ? "#f4c430" : "none"}
                      stroke={filled ? "#d4961a" : "#cbb9a3"}
                      strokeWidth={1.6}
                    />
                  </button>
                );
              })}
            </div>

            <span className="rmd-rating-chip">
              {activeRating > 0
                ? `${activeRating}/5 · ${STAR_LABELS[activeRating]}`
                : "Tap a star to rate"}
            </span>
          </div>

          {error && (
            <div className="rmd-error" role="alert">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="rmd-label" htmlFor="rmd-review-comment">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <MessageSquare size={12} /> Your Review
              </span>
              <span style={{ fontWeight: 600, color: "#766267" }}>Optional</span>
            </label>
            <textarea
              id="rmd-review-comment"
              className="rmd-textarea"
              placeholder="What did you like about freshness, packaging, or quality?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={4}
            />
            <div className="rmd-char">{comment.length} / 500</div>
          </div>
        </div>

        <div className="rmd-foot">
          <button type="button" className="rmd-btn-cancel" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="rmd-btn-submit"
            onClick={handleSubmit}
            disabled={loading}
          >
            <Send size={14} />
            {loading ? "Submitting…" : "Submit Review"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
