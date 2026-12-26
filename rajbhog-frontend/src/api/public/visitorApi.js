import axios from "axios";

const publicVisitorClient = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL || ""}/api/public/visitors`,
  headers: { "Content-Type": "application/json" },
});

const VISITOR_KEY_STORAGE = "rb_visitor_key";
const VISIT_TRACKED_SESSION = "rb_visit_tracked";

export function getOrCreateVisitorKey() {
  try {
    let key = localStorage.getItem(VISITOR_KEY_STORAGE);
    if (!key) {
      key =
        (typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
      localStorage.setItem(VISITOR_KEY_STORAGE, key);
    }
    return key;
  } catch {
    return `v_${Date.now()}`;
  }
}

export function getVisitorContext() {
  const params = new URLSearchParams(window.location.search);
  const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;
  return {
    visitorKey: getOrCreateVisitorKey(),
    landingPage: window.location.pathname || "/",
    referrer: document.referrer || "",
    utmSource: params.get("utm_source") || "",
    utmMedium: params.get("utm_medium") || "",
    utmCampaign: params.get("utm_campaign") || "",
    deviceType: isMobile ? "MOBILE" : "DESKTOP",
  };
}

export async function trackVisitorVisitOnce() {
  try {
    if (sessionStorage.getItem(VISIT_TRACKED_SESSION)) return;
    sessionStorage.setItem(VISIT_TRACKED_SESSION, "1");
    await publicVisitorClient.post("/track", getVisitorContext());
  } catch {
    // non-blocking analytics
  }
}

export async function subscribeVisitorLead({ email, fullName, phoneNumber }) {
  const ctx = getVisitorContext();
  const res = await publicVisitorClient.post("/subscribe", {
    email,
    fullName: fullName || undefined,
    phoneNumber: phoneNumber || undefined,
    visitorKey: ctx.visitorKey,
    sourcePage: ctx.landingPage,
    utmSource: ctx.utmSource,
    utmMedium: ctx.utmMedium,
    utmCampaign: ctx.utmCampaign,
    referrer: ctx.referrer,
    deviceType: ctx.deviceType,
    marketingConsent: true,
  });
  return res.data;
}
