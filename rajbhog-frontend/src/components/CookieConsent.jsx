import { useEffect, useState } from "react";
import { Cookie, Lock, MapPin, ShieldCheck, SlidersHorizontal, Sparkles, X } from "lucide-react";
import {
  DEFAULT_COOKIE_PREFS,
  OPEN_COOKIE_MODAL_EVENT,
  getCookiePreferences,
  saveCookiePreferences,
} from "../utils/cookieManager";
import "../styles/CookieConsent.css";

export default function CookieConsent() {
  const [prefs, setPrefs] = useState(() => getCookiePreferences());
  const [showBanner, setShowBanner] = useState(() => !getCookiePreferences());
  const [showModal, setShowModal] = useState(false);
  const [functional, setFunctional] = useState(
    () => getCookiePreferences()?.functional ?? DEFAULT_COOKIE_PREFS.functional
  );
  const [analytics, setAnalytics] = useState(
    () => getCookiePreferences()?.analytics ?? DEFAULT_COOKIE_PREFS.analytics
  );

  useEffect(() => {
    const handleOpen = () => {
      const current = getCookiePreferences() || DEFAULT_COOKIE_PREFS;
      setFunctional(current.functional);
      setAnalytics(current.analytics);
      setShowModal(true);
    };
    window.addEventListener(OPEN_COOKIE_MODAL_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_COOKIE_MODAL_EVENT, handleOpen);
  }, []);

  const acceptAll = () => {
    const saved = saveCookiePreferences({ functional: true, analytics: true });
    setPrefs(saved);
    setFunctional(true);
    setAnalytics(true);
    setShowBanner(false);
    setShowModal(false);
  };

  const acceptEssentialOnly = () => {
    const saved = saveCookiePreferences({ functional: false, analytics: false });
    setPrefs(saved);
    setFunctional(false);
    setAnalytics(false);
    setShowBanner(false);
    setShowModal(false);
  };

  const saveCustom = () => {
    const saved = saveCookiePreferences({ functional, analytics });
    setPrefs(saved);
    setShowBanner(false);
    setShowModal(false);
  };

  if (!showBanner && !showModal && prefs) return null;

  return (
    <>
      {showBanner && !showModal && (
        <aside
          className="rbck-banner"
          role="dialog"
          aria-label="Cookie preferences"
        >
          <div className="rbck-banner-left">
            <span className="rbck-icon" aria-hidden="true">
              <Cookie size={18} />
            </span>
            <div className="rbck-copy">
              <strong>Cookies &amp; Session Security</strong>
              <p>
                RAJBHOG uses encrypted <code>HttpOnly</code> session cookies for
                secure sign-in and optional cookies for delivery location and
                offers.
              </p>
            </div>
          </div>

          <div className="rbck-actions">
            <button
              type="button"
              className="rbck-btn rbck-btn--ghost"
              onClick={() => setShowModal(true)}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Manage</span>
            </button>
            <button
              type="button"
              className="rbck-btn rbck-btn--secondary"
              onClick={acceptEssentialOnly}
            >
              Essential Only
            </button>
            <button
              type="button"
              className="rbck-btn rbck-btn--primary"
              onClick={acceptAll}
            >
              Accept All
            </button>
          </div>
        </aside>
      )}

      {showModal && (
        <div
          className="rbck-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rbck-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div className="rbck-modal">
            <div className="rbck-modal-head">
              <div className="rbck-modal-title-wrap">
                <span className="rbck-icon" aria-hidden="true">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <h2 id="rbck-modal-title">Cookie &amp; Privacy Settings</h2>
                  <p>Control how RAJBHOG uses cookies in your browser.</p>
                </div>
              </div>
              <button
                type="button"
                className="rbck-close"
                onClick={() => setShowModal(false)}
                aria-label="Close cookie settings"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rbck-modal-body">
              <div className="rbck-item">
                <div className="rbck-item-info">
                  <div className="rbck-item-head">
                    <Lock size={14} aria-hidden="true" />
                    <strong>Strictly Necessary (HttpOnly Auth &amp; Security)</strong>
                  </div>
                  <p>
                    Includes the encrypted <code>rb_auth</code> HttpOnly cookie
                    for OTP/Google login, cart integrity, and fraud protection.
                    Always active.
                  </p>
                </div>
                <span className="rbck-always">Always On</span>
              </div>

              <label className="rbck-item rbck-item--toggle">
                <div className="rbck-item-info">
                  <div className="rbck-item-head">
                    <MapPin size={14} aria-hidden="true" />
                    <strong>Functional (Delivery Location &amp; Preferences)</strong>
                  </div>
                  <p>
                    Remembers your Nokha/Sasaram delivery address check and
                    sign-in method preference across visits.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={functional}
                  onChange={(e) => setFunctional(e.target.checked)}
                />
              </label>

              <label className="rbck-item rbck-item--toggle">
                <div className="rbck-item-info">
                  <div className="rbck-item-head">
                    <Sparkles size={14} aria-hidden="true" />
                    <strong>Offers &amp; Analytics</strong>
                  </div>
                  <p>
                    Helps us surface relevant festival coupon popups and
                    understand store visit patterns.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                />
              </label>
            </div>

            <div className="rbck-modal-foot">
              <button
                type="button"
                className="rbck-btn rbck-btn--secondary"
                onClick={acceptEssentialOnly}
              >
                Essential Only
              </button>
              <button
                type="button"
                className="rbck-btn rbck-btn--primary"
                onClick={saveCustom}
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
