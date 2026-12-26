import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, Copy, Sparkles, Tag, X } from "lucide-react";
import {
  getOfferFeed,
  getPublicBannerCoupons,
} from "../api/user/couponApi";
import { getCachedPublic } from "../utils/publicDataCache";
import { useLiveUpdates } from "../hooks/useLiveUpdates";

const TIER_LABELS = {
  NEW_USER: "New User",
  RETURNING: "Welcome Back",
  PREMIUM: "VIP Premium",
  ALL: "Store Offer",
};

function formatDiscount(c) {
  if (!c) return "";
  if (c.discountType === "PERCENT") {
    return `${Number(c.discountValue)}% OFF`;
  }
  return `₹${Number(c.discountValue)} OFF`;
}

export default function PromoBannerBar() {
  const role = localStorage.getItem("role");
  const isVisibleRole = !role || role === "CUSTOMER";

  const [banners, setBanners] = useState([]);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedCode, setCopiedCode] = useState(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem("rb_promo_bar_dismissed") === "1";
    } catch {
      return false;
    }
  });

  const loadBanners = useCallback(async () => {
    if (!isVisibleRole) return;
    try {
      const [settingsRes, couponRes] = await Promise.all([
        getCachedPublic("/api/settings/public").catch(() => ({ data: null })),
        role === "CUSTOMER"
          ? getOfferFeed().catch(() => ({ data: null }))
          : getPublicBannerCoupons().catch(() => ({ data: [] })),
      ]);

      setMaintenanceMode(
        Boolean(settingsRes?.data?.maintenanceMode) ||
          (settingsRes?.data?.enforceServiceHours !== false &&
            settingsRes?.data?.serviceOpenNow === false),
      );

      if (role === "CUSTOMER") {
        const list = couponRes?.data?.bannerCoupons || [];
        setBanners(Array.isArray(list) ? list : []);
      } else {
        const list = couponRes?.data || [];
        setBanners(Array.isArray(list) ? list : []);
      }
    } catch {
      // Non-blocking promo strip
    }
  }, [isVisibleRole, role]);

  useEffect(() => {
    if (!isVisibleRole) return;
    const t = setTimeout(loadBanners, 0);
    return () => clearTimeout(t);
  }, [isVisibleRole, loadBanners]);

  useLiveUpdates(["COUPON_UPDATED", "SETTINGS_UPDATED"], () => {
    loadBanners();
  });

  useEffect(() => {
    if (banners.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (!isVisibleRole || maintenanceMode || dismissed || banners.length === 0) {
    return null;
  }

  const current = banners[activeIndex % banners.length];
  if (!current) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopiedCode(current.code);
      toast.success(`Coupon "${current.code}" copied!`);
      setTimeout(() => setCopiedCode((p) => (p === current.code ? null : p)), 1800);
    } catch {
      toast.error("Could not copy coupon code");
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("rb_promo_bar_dismissed", "1");
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="region"
      aria-label="Storefront promotion"
      className="rb-promo-bar"
    >
      <span className="rb-promo-bar-badge">
        <Sparkles size={12} />
        <span>{TIER_LABELS[current.userType] || "Offer"}</span>
      </span>

      <span className="rb-promo-bar-text">
        {current.bannerText?.trim()
          ? current.bannerText
          : `Save ${formatDiscount(current)} on orders above ₹${Number(current.minOrderAmount || 0)}`}
      </span>

      <button
        type="button"
        className="rb-promo-bar-code"
        onClick={handleCopy}
        title="Copy coupon code"
      >
        <Tag size={12} />
        <span>{current.code}</span>
        {copiedCode === current.code ? <Check size={12} /> : <Copy size={12} />}
      </button>

      <button
        type="button"
        className="rb-promo-bar-close"
        onClick={handleDismiss}
        aria-label="Dismiss promo banner"
      >
        <X size={13} />
      </button>
    </div>
  );
}
