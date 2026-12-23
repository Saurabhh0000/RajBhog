import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Crown,
  Gift,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import {
  getOfferFeed,
  getPublicBannerCoupons,
} from "../api/user/couponApi";
import { useLiveUpdates } from "../hooks/useLiveUpdates";

const ONE_HOUR_MS = 60 * 60 * 1000;
const LAST_SHOWN_KEY = "rb_promo_last_shown_at";
const JUST_LOGGED_IN_KEY = "rb_just_logged_in";
const NEW_USER_SHOWN_KEY = "rb_new_user_promo_shown";
const GUEST_DISMISSED_KEY = "rb_guest_promo_dismissed";

const SEGMENT_META = {
  NEW_USER: {
    eyebrow: "New Customer Welcome",
    title: "Welcome to RAJBHOG!",
    subtitle:
      "Enjoy exclusive first-order savings on fresh staples, pure ghee, and daily kitchen essentials.",
    Icon: Gift,
  },
  RETURNING: {
    eyebrow: "Returning Member Offer",
    title: "Great to See You Again!",
    subtitle:
      "Thank you for shopping with RAJBHOG. Apply these active member coupons at checkout.",
    Icon: Sparkles,
  },
  PREMIUM: {
    eyebrow: "VIP Premium Member",
    title: "Exclusive VIP Rewards",
    subtitle:
      "As a valued RAJBHOG Premium shopper, you unlock our highest savings and priority offers.",
    Icon: Crown,
  },
  ALL: {
    eyebrow: "Storewide Savings",
    title: "Fresh Deals Just for You",
    subtitle:
      "Copy any coupon below and apply it at checkout to save on your next RAJBHOG order.",
    Icon: Tag,
  },
};

const COUPON_BADGE = {
  NEW_USER: "New Customer",
  RETURNING: "Returning User",
  PREMIUM: "VIP Premium",
  ALL: "All Users",
};

function formatDiscount(c) {
  if (!c) return "";
  if (c.discountType === "PERCENT") {
    return `${Number(c.discountValue)}% OFF`;
  }
  return `₹${Number(c.discountValue)} OFF`;
}

function formatExpiry(expiryAt) {
  if (!expiryAt) return "";
  const d = new Date(expiryAt);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function PromoDiscountPopup({ mode = "customer" }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [segment, setSegment] = useState(mode === "guest" ? "NEW_USER" : "ALL");
  const [coupons, setCoupons] = useState([]);
  const [copiedCode, setCopiedCode] = useState(null);
  const seenCodesRef = useRef(new Set());
  const initializedRef = useRef(false);

  const markShownNow = useCallback((seg) => {
    try {
      localStorage.setItem(LAST_SHOWN_KEY, String(Date.now()));
      sessionStorage.removeItem(JUST_LOGGED_IN_KEY);
      if (seg === "NEW_USER") {
        sessionStorage.setItem(NEW_USER_SHOWN_KEY, "1");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const evaluateTrigger = useCallback(
    (list, seg, fromLiveEvent = false) => {
      if (!Array.isArray(list) || list.length === 0) return;

      if (mode === "guest") {
        let dismissed = false;
        try {
          dismissed = sessionStorage.getItem(GUEST_DISMISSED_KEY) === "1";
        } catch {
          dismissed = false;
        }
        if (!dismissed) {
          setTimeout(() => setOpen(true), 1100);
        }
        return;
      }

      if (fromLiveEvent) {
        const hasNewBanner = list.some(
          (c) => c.showBanner && !seenCodesRef.current.has(c.code),
        );
        list.forEach((c) => seenCodesRef.current.add(c.code));
        if (hasNewBanner) {
          markShownNow(seg);
          setOpen(true);
        }
        return;
      }

      list.forEach((c) => seenCodesRef.current.add(c.code));

      let justLoggedIn = false;
      let newUserShown = false;
      let lastShownAt = 0;

      try {
        justLoggedIn = sessionStorage.getItem(JUST_LOGGED_IN_KEY) === "1";
        newUserShown = sessionStorage.getItem(NEW_USER_SHOWN_KEY) === "1";
        lastShownAt = Number(localStorage.getItem(LAST_SHOWN_KEY) || "0");
      } catch {
        // ignore
      }

      const hourElapsed =
        !lastShownAt || Date.now() - lastShownAt >= ONE_HOUR_MS;
      const isNewCustomerFirstVisit = seg === "NEW_USER" && !newUserShown;

      if (justLoggedIn || isNewCustomerFirstVisit || hourElapsed) {
        setTimeout(() => {
          markShownNow(seg);
          setOpen(true);
        }, 900);
      }
    },
    [markShownNow, mode],
  );

  const loadOffers = useCallback(
    async (fromLiveEvent = false) => {
      try {
        if (mode === "guest") {
          const res = await getPublicBannerCoupons();
          const list = Array.isArray(res?.data) ? res.data : [];
          setSegment("NEW_USER");
          setCoupons(list);
          evaluateTrigger(list, "NEW_USER", fromLiveEvent);
        } else {
          const res = await getOfferFeed();
          const data = res?.data;
          if (!data) return;
          const seg = data.segment || "ALL";
          const list = Array.isArray(data.popupCoupons) ? data.popupCoupons : [];
          setSegment(seg);
          setCoupons(list);
          evaluateTrigger(list, seg, fromLiveEvent);
        }
      } catch {
        // Silent failure if user has no active offers
      }
    },
    [evaluateTrigger, mode],
  );

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const t = setTimeout(() => loadOffers(false), 0);
    return () => clearTimeout(t);
  }, [loadOffers]);

  // Hourly check for active users (for ALL / Returning / Premium offers)
  useEffect(() => {
    if (mode !== "customer") return undefined;
    const interval = setInterval(() => {
      if (coupons.length === 0 || open) return;
      let lastShownAt = 0;
      try {
        lastShownAt = Number(localStorage.getItem(LAST_SHOWN_KEY) || "0");
      } catch {
        lastShownAt = 0;
      }
      if (!lastShownAt || Date.now() - lastShownAt >= ONE_HOUR_MS) {
        markShownNow(segment);
        setOpen(true);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [coupons.length, markShownNow, mode, open, segment]);

  useLiveUpdates(["COUPON_UPDATED"], () => {
    if (mode === "customer") {
      loadOffers(true);
    }
  });

  const handleClose = () => {
    setOpen(false);
    if (mode === "guest") {
      try {
        sessionStorage.setItem(GUEST_DISMISSED_KEY, "1");
      } catch {
        // ignore
      }
    } else {
      markShownNow(segment);
    }
  };

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Coupon "${code}" copied! Apply it at checkout.`);
      setTimeout(() => setCopiedCode((p) => (p === code ? null : p)), 1800);
    } catch {
      toast.error("Could not copy coupon code");
    }
  };

  const handleShopNow = () => {
    handleClose();
    if (mode === "guest") {
      navigate("/login");
    } else {
      navigate("/user/categories");
    }
  };

  if (!open || coupons.length === 0) return null;

  const meta = SEGMENT_META[segment] || SEGMENT_META.ALL;
  const TierIcon = meta.Icon;

  return (
    <div
      className="rb-promo-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rb-promo-modal-title"
      onClick={handleClose}
    >
      <div className="rb-promo-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rb-promo-modal-head">
          <div className="rb-promo-modal-eyebrow">
            <TierIcon size={13} />
            <span>{meta.eyebrow}</span>
          </div>
          <button
            type="button"
            className="rb-promo-modal-close"
            onClick={handleClose}
            aria-label="Close offer popup"
          >
            <X size={16} />
          </button>
          <h2 id="rb-promo-modal-title" className="rb-promo-modal-title">
            {meta.title}
          </h2>
          <p className="rb-promo-modal-sub">{meta.subtitle}</p>
        </div>

        <div className="rb-promo-modal-body">
          <div className="rb-promo-coupon-list">
            {coupons.slice(0, 4).map((c) => (
              <div key={c.id || c.code} className="rb-promo-coupon-card">
                <div className="rb-promo-coupon-left">
                  <div className="rb-promo-coupon-badges">
                    <span className="rb-promo-discount-pill">
                      {formatDiscount(c)}
                    </span>
                    <span className="rb-promo-tier-pill">
                      {COUPON_BADGE[c.userType] || "Offer"}
                    </span>
                  </div>
                  <p className="rb-promo-coupon-desc">
                    {c.bannerText?.trim()
                      ? c.bannerText
                      : `Save ${formatDiscount(c)} on orders of ₹${Number(c.minOrderAmount || 0)} or more`}
                  </p>
                  <div className="rb-promo-coupon-meta">
                    <span>Min. order ₹{Number(c.minOrderAmount || 0)}</span>
                    {c.expiryAt && (
                      <span>
                        <Clock size={11} /> Valid till {formatExpiry(c.expiryAt)}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className="rb-promo-copy-btn"
                  onClick={() => handleCopy(c.code)}
                >
                  <span className="rb-promo-code-text">{c.code}</span>
                  <span className="rb-promo-code-action">
                    {copiedCode === c.code ? (
                      <>
                        <Check size={13} /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={13} /> Copy
                      </>
                    )}
                  </span>
                </button>
              </div>
            ))}
          </div>

          <div className="rb-promo-modal-footer">
            <button
              type="button"
              className="rb-promo-cta"
              onClick={handleShopNow}
            >
              <span>
                {mode === "guest" ? "Sign In & Claim Offer" : "Shop & Apply Offer"}
              </span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="rb-promo-later"
              onClick={handleClose}
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
