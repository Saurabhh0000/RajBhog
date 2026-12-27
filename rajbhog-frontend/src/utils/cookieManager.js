export const CONSENT_COOKIE_NAME = "rb_cookie_consent";
export const OPEN_COOKIE_MODAL_EVENT = "rb:open-cookie-settings";

export const DEFAULT_COOKIE_PREFS = {
  essential: true,
  functional: true,
  analytics: true,
  updatedAt: null,
};

export function getCookie(name) {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setCookie(name, value, days = 180) {
  if (typeof document === "undefined") return;
  const maxAge = Math.max(0, Math.floor(days * 86400));
  const isHttps = window.location.protocol === "https:";
  const securePart = isHttps ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${securePart}`;
}

export function deleteCookie(name) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function getCookiePreferences() {
  try {
    const raw = getCookie(CONSENT_COOKIE_NAME);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      essential: true,
      functional: Boolean(parsed.functional),
      analytics: Boolean(parsed.analytics),
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return null;
  }
}

export function saveCookiePreferences({ functional, analytics }) {
  const payload = {
    essential: true,
    functional: Boolean(functional),
    analytics: Boolean(analytics),
    updatedAt: new Date().toISOString(),
  };
  setCookie(CONSENT_COOKIE_NAME, JSON.stringify(payload), 180);
  return payload;
}

export function openCookieSettingsModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_COOKIE_MODAL_EVENT));
  }
}
