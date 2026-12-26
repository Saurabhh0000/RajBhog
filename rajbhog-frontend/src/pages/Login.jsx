import { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { sendOtp, verifyOtp } from "../api/admin/authApi";
import { addToCart } from "../api/user/cartApi";
import { getErrorMessage } from "../utils/getErrorMessage";
import { adminRoute } from "../routes/adminPath";
import { validateEmail, validateOtp } from "../utils/validators";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Info,
  KeyRound,
  Leaf,
  Lock,
  Mail,
  MapPin,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Truck,
  X,
  Zap,
} from "lucide-react";
import Navbar from "../components/Navbar";
import heroEssentialsImg from "../assets/home/hero-essentials.jpg";
import "../styles/Login.css";

/* ══════════════════════════════════════════════════════════
   MODERN TOAST SYSTEM — Branded, animated, mobile-ready
══════════════════════════════════════════════════════════ */

let toastId = 0;
const toastListeners = new Set();

function emitToast(t) {
  toastListeners.forEach((cb) => cb(t));
}

const toast = {
  success: (title, msg) =>
    emitToast({ id: ++toastId, type: "success", title, msg }),
  error: (title, msg) =>
    emitToast({ id: ++toastId, type: "error", title, msg }),
  info: (title, msg) => emitToast({ id: ++toastId, type: "info", title, msg }),
};

const TOAST_META = {
  success: { Icon: CheckCircle2, label: "Success" },
  error: { Icon: AlertCircle, label: "Attention" },
  info: { Icon: Info, label: "Update" },
};

const TOAST_DURATION = 4200;

function ToastItem({ toast: t, onRemove }) {
  const [exiting, setExiting] = useState(false);

  const dismiss = useCallback(() => {
    setExiting(true);
    setTimeout(() => onRemove(t.id), 240);
  }, [onRemove, t.id]);

  useEffect(() => {
    const timer = setTimeout(dismiss, TOAST_DURATION);
    return () => clearTimeout(timer);
  }, [dismiss]);

  const meta = TOAST_META[t.type] || TOAST_META.info;
  const Icon = meta.Icon;

  return (
    <div
      className={`rbl-toast rbl-toast--${t.type} ${
        exiting ? "rbl-toast--exit" : ""
      }`}
      role={t.type === "error" ? "alert" : "status"}
    >
      <span className="rbl-toast-icon" aria-hidden="true">
        <Icon size={18} />
      </span>
      <div className="rbl-toast-body">
        <p className="rbl-toast-title">{t.title || meta.label}</p>
        {t.msg && <p className="rbl-toast-msg">{t.msg}</p>}
      </div>
      <button
        type="button"
        className="rbl-toast-close"
        onClick={dismiss}
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </div>
  );
}

function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handler = (t) => setToasts((prev) => [...prev.slice(-2), t]);
    toastListeners.add(handler);
    return () => toastListeners.delete(handler);
  }, []);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  if (!toasts.length) return null;

  return (
    <div className="rbl-toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onRemove={remove} />
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   INLINE FORM ALERT
══════════════════════════════════════════════════════════ */
function InlineAlert({ type, message, onDismiss }) {
  if (!message) return null;
  const Icon = type === "error" ? AlertCircle : CheckCircle2;
  return (
    <div className={`rbl-alert rbl-alert--${type}`} role="alert">
      <Icon size={16} className="rbl-alert-icon" />
      <span className="rbl-alert-text">{message}</span>
      {onDismiss && (
        <button
          type="button"
          className="rbl-alert-close"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   HIGHLIGHTS DATA
══════════════════════════════════════════════════════════ */
const BRAND_HIGHLIGHTS = [
  { Icon: Zap, text: "Same-day delivery from our local kirana" },
  { Icon: Leaf, text: "Fresh, quality-verified stock every morning" },
  { Icon: ShieldCheck, text: "Passwordless OTP security — zero passwords" },
  { Icon: MapPin, text: "Trusted neighbourhood store in Bihar" },
];

const QUICK_TRUST = [
  { Icon: Store, label: "Local Kirana", sub: "Verified store" },
  { Icon: Truck, label: "Fast Delivery", sub: "Doorstep drop" },
  { Icon: ShieldCheck, label: "OTP Secured", sub: "Safe login" },
  { Icon: Tag, label: "Fair Prices", sub: "Honest rates" },
];

/* ══════════════════════════════════════════════════════════
   MAIN LOGIN COMPONENT
══════════════════════════════════════════════════════════ */
export default function Login() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState("EMAIL");
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(30);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpStatus, setOtpStatus] = useState("");
  const [alert, setAlert] = useState({ type: "", message: "" });
  const [fieldErrors, setFieldErrors] = useState({ email: "", otp: "" });

  const firstOtpRef = useRef(null);

  /* Countdown timer */
  useEffect(() => {
    if (step === "OTP" && timer > 0) {
      const t = setTimeout(() => setTimer((p) => p - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [step, timer]);

  /* Auto-focus first OTP box */
  useEffect(() => {
    if (step === "OTP") {
      const id = setTimeout(() => document.getElementById("otp-0")?.focus(), 100);
      return () => clearTimeout(id);
    }
  }, [step]);

  const showAlert = (type, message) => setAlert({ type, message });
  const clearAlert = () => setAlert({ type: "", message: "" });

  /* Show clear notice if redirected after admin deactivated rider account */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const savedMsg = (() => {
      try {
        const m = sessionStorage.getItem("rb_deactivated_msg");
        if (m) sessionStorage.removeItem("rb_deactivated_msg");
        return m;
      } catch {
        return null;
      }
    })();

    if (params.get("reason") === "deactivated" || savedMsg) {
      const msg =
        savedMsg ||
        "Your delivery partner account has been deactivated. Please contact the store admin.";
      setAlert({ type: "error", message: msg });
      toast.error("Account Deactivated", msg);
    }
  }, []);

  /* ─── Send OTP ─────────────────────────────────────────── */
  const handleSendOtp = async () => {
    clearAlert();
    const trimmed = email.trim();
    const emailErr = validateEmail(trimmed);
    if (emailErr) {
      setFieldErrors((prev) => ({ ...prev, email: emailErr }));
      showAlert("error", emailErr);
      toast.error(!trimmed ? "Missing Email" : "Invalid Email", emailErr);
      return;
    }
    setFieldErrors((prev) => ({ ...prev, email: "" }));
    try {
      setLoading(true);
      await sendOtp(trimmed);
      showAlert("success", "OTP sent! Please check your inbox.");
      toast.success("OTP Sent", `A 6-digit code was sent to ${trimmed}`);
      setStep("OTP");
      setTimer(30);
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to send OTP. Please try again.");
      const isDeactivated = msg.toLowerCase().includes("deactivated");
      showAlert("error", msg);
      toast.error(isDeactivated ? "Account Deactivated" : "Delivery Failed", msg);
    } finally {
      setLoading(false);
    }
  };

  /* ─── Verify OTP ───────────────────────────────────────── */
  const handleVerifyOtp = async () => {
    clearAlert();
    const otpValue = otp.join("");
    const otpErr = validateOtp(otpValue, 6);
    if (otpErr) {
      setFieldErrors((prev) => ({ ...prev, otp: otpErr }));
      setOtpStatus("error");
      showAlert("error", otpErr);
      toast.error("Incomplete Code", otpErr);
      return;
    }
    setFieldErrors((prev) => ({ ...prev, otp: "" }));
    try {
      setLoading(true);
      const res = await verifyOtp(email.trim(), otpValue);
      setOtpStatus("success");
      const name = email.trim().split("@")[0];
      const welcomeMsg = res.data.isNewUser
        ? `Welcome aboard, ${name}! Your account is ready.`
        : `Great to see you again, ${name}!`;
      showAlert("success", welcomeMsg);
      toast.success(
        res.data.isNewUser ? "Welcome to RAJBHOG" : "Welcome Back",
        res.data.isNewUser
          ? "Your neighbourhood kirana is ready."
          : "Your cart and orders are waiting."
      );
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);
      if (res.data.role === "CUSTOMER") {
        sessionStorage.setItem("rb_just_logged_in", "1");
      }

      const pendingCart =
        res.data.role === "CUSTOMER" ? localStorage.getItem("pendingCart") : null;
      if (pendingCart) {
        try {
          await addToCart(JSON.parse(pendingCart));
          localStorage.removeItem("pendingCart");
          toast.info("Cart Restored", "We added your selected item back to cart.");
          setTimeout(() => {
            window.location.href = "/user/cart";
          }, 900);
          return;
        } catch (err) {
          console.error(err);
          showAlert("error", "Failed to restore cart item.");
        }
      }
      setTimeout(() => {
        if (res.data.role === "ADMIN") {
          window.location.href = adminRoute("dashboard");
        } else if (res.data.role === "DELIVERY_BOY") {
          window.location.href = "/delivery/dashboard";
        } else {
          window.location.href = "/user/dashboard";
        }
      }, 900);
    } catch (err) {
      const msg = getErrorMessage(err, "Invalid OTP. Please check and try again.");
      const isDeactivated = msg.toLowerCase().includes("deactivated");
      setOtpStatus("error");
      setOtp(["", "", "", "", "", ""]);
      showAlert("error", msg);
      toast.error(isDeactivated ? "Account Deactivated" : "Wrong Code", msg);
      setTimeout(() => {
        setOtpStatus("");
        clearAlert();
        document.getElementById("otp-0")?.focus();
      }, 2200);
    } finally {
      setLoading(false);
    }
  };

  /* ─── OTP Box Handlers ─────────────────────────────────── */
  const handleOtpChange = (index, value) => {
    const v = value.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = v;
    setOtp(next);
    if (otpStatus) setOtpStatus("");
    if (fieldErrors.otp) setFieldErrors((prev) => ({ ...prev, otp: "" }));
    if (v && index < 5) document.getElementById(`otp-${index + 1}`)?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
    if (e.key === "Enter") handleVerifyOtp();
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    const digits = pasted.split("");
    while (digits.length < 6) digits.push("");
    setOtp(digits);
    const targetIdx = Math.min(pasted.length, 5);
    document.getElementById(`otp-${targetIdx}`)?.focus();
  };

  const handleBack = () => {
    setStep("EMAIL");
    setOtp(["", "", "", "", "", ""]);
    setOtpStatus("");
    clearAlert();
  };

  return (
    <>
      <Navbar />
      <ToastContainer />

      <main className="rbl-page">
        {/* Subtle editorial watermark */}
        <span className="rbl-page-watermark" aria-hidden="true">
          RAJBHOG
        </span>

        <div className="rbl-shell">
          {/* ══ LEFT — ROYAL EDITORIAL SHOWCASE ══ */}
          <section className="rbl-showcase" aria-label="About RAJBHOG">
            <img
              src={heroEssentialsImg}
              alt=""
              className="rbl-showcase-bg"
              aria-hidden="true"
            />
            <div className="rbl-showcase-scrim" aria-hidden="true" />

            <div className="rbl-showcase-inner">
              {/* Brand lockup */}
              <div className="rbl-brand-lockup">
                <div className="rbl-brand-word">
                  <span className="rbl-brand-raj">RAJ</span>
                  <span className="rbl-brand-bhog">BHOG</span>
                </div>
                <p className="rbl-brand-tagline">जो भी खाए, दोस्त बन जाए</p>
              </div>

              {/* Welcome message */}
              <div className="rbl-showcase-copy">
                <span className="rbl-eyebrow-dark">
                  <Sparkles size={12} />
                  <span>Pure · Trusted · Honest</span>
                </span>
                <h2>
                  Your neighbourhood kirana, <em>elevated.</em>
                </h2>
                <p>
                  Sign in securely in seconds to browse daily essentials, track
                  orders, apply coupons and enjoy doorstep delivery.
                </p>
              </div>

              {/* Highlight list (hidden in compact mobile header) */}
              <ul className="rbl-highlight-list">
                {BRAND_HIGHLIGHTS.map((item) => {
                  const Icon = item.Icon;
                  return (
                    <li key={item.text}>
                      <span className="rbl-highlight-icon" aria-hidden="true">
                        <Icon size={15} />
                      </span>
                      <span>{item.text}</span>
                    </li>
                  );
                })}
              </ul>

              {/* Trust tiles (desktop only) */}
              <div className="rbl-showcase-grid">
                {QUICK_TRUST.map((item) => {
                  const Icon = item.Icon;
                  return (
                    <div key={item.label} className="rbl-showcase-tile">
                      <span className="rbl-tile-icon" aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      <div>
                        <strong>{item.label}</strong>
                        <span>{item.sub}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ══ RIGHT — AUTH FORM PANEL ══ */}
          <section className="rbl-form-panel">
            <div className="rbl-form-top">
              <Link to="/" className="rbl-home-link">
                <ArrowLeft size={15} />
                <span>Back to store</span>
              </Link>

              <div className="rbl-step-pills" aria-label="Sign in progress">
                <span
                  className={`rbl-step-pill ${
                    step === "EMAIL" ? "is-active" : "is-done"
                  }`}
                >
                  {step === "OTP" ? <CheckCircle2 size={12} /> : "1"} Email
                </span>
                <span className="rbl-step-line" aria-hidden="true" />
                <span
                  className={`rbl-step-pill ${step === "OTP" ? "is-active" : ""}`}
                >
                  2 OTP
                </span>
              </div>
            </div>

            <div className="rbl-form-wrap">
              {/* ── EMAIL STEP ── */}
              {step === "EMAIL" && (
                <div className="rbl-card" key="email-step">
                  <div className="rbl-form-badge">
                    <ShieldCheck size={13} />
                    <span>Passwordless OTP Login</span>
                  </div>

                  <h1 className="rbl-title">
                    Sign in to <em>RAJBHOG</em>
                  </h1>
                  <p className="rbl-sub">
                    No password needed. We&apos;ll send a one-time 6-digit code
                    straight to your email inbox.
                  </p>

                  <InlineAlert
                    type={alert.type}
                    message={alert.message}
                    onDismiss={clearAlert}
                  />

                  <form
                    className="rbl-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendOtp();
                    }}
                    noValidate
                  >
                    <div className="rbl-field">
                      <label className="rbl-label" htmlFor="rb-email">
                        Email address
                      </label>
                      <div className={`rbl-input-box ${fieldErrors.email ? "rb-input-invalid" : ""}`}>
                        <Mail size={17} className="rbl-input-icon" aria-hidden="true" />
                        <input
                          id="rb-email"
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
                          }}
                          className="rbl-input"
                          autoComplete="email"
                          inputMode="email"
                          aria-invalid={Boolean(fieldErrors.email)}
                        />
                      </div>
                      {fieldErrors.email && (
                        <span className="rb-field-error" role="alert">{fieldErrors.email}</span>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="rbl-submit-btn"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="rbl-spinner" aria-hidden="true" />
                          <span>Sending OTP…</span>
                        </>
                      ) : (
                        <>
                          <span>Continue with OTP</span>
                          <ArrowRight size={17} />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="rbl-divider">
                    <span>Secured by RAJBHOG</span>
                  </div>

                  <div className="rbl-trust-pills">
                    <span>
                      <Lock size={12} /> Encrypted
                    </span>
                    <span>
                      <Zap size={12} /> Instant OTP
                    </span>
                    <span>
                      <CheckCircle2 size={12} /> Verified Store
                    </span>
                  </div>
                </div>
              )}

              {/* ── OTP STEP ── */}
              {step === "OTP" && (
                <div className="rbl-card" key="otp-step">
                  <div className="rbl-form-badge rbl-form-badge--gold">
                    <KeyRound size={13} />
                    <span>Verification Step</span>
                  </div>

                  <h1 className="rbl-title">
                    Enter your <em>OTP</em>
                  </h1>

                  <div className="rbl-email-pill">
                    <span className="rbl-email-pill-icon" aria-hidden="true">
                      <Mail size={15} />
                    </span>
                    <div className="rbl-email-pill-body">
                      <span className="rbl-email-pill-label">Code sent to</span>
                      <span className="rbl-email-pill-value">{email}</span>
                    </div>
                    <button
                      type="button"
                      className="rbl-email-edit"
                      onClick={handleBack}
                    >
                      Edit
                    </button>
                  </div>

                  <InlineAlert
                    type={alert.type}
                    message={alert.message}
                    onDismiss={clearAlert}
                  />

                  <form
                    className="rbl-form"
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleVerifyOtp();
                    }}
                  >
                    <label className="rbl-label" htmlFor="otp-0">
                      Enter 6-digit verification code
                    </label>
                    <div
                      className={`rbl-otp-row ${
                        otpStatus === "error" ? "is-error" : ""
                      } ${otpStatus === "success" ? "is-success" : ""}`}
                      onPaste={handleOtpPaste}
                    >
                      {otp.map((digit, index) => (
                        <input
                          key={index}
                          id={`otp-${index}`}
                          ref={index === 0 ? firstOtpRef : undefined}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(index, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(index, e)}
                          className="rbl-otp-box"
                          autoComplete={index === 0 ? "one-time-code" : "off"}
                          aria-label={`OTP digit ${index + 1}`}
                        />
                      ))}
                    </div>
                    {fieldErrors.otp && (
                      <span className="rb-field-error" role="alert">{fieldErrors.otp}</span>
                    )}

                    <button
                      type="submit"
                      className="rbl-submit-btn rbl-submit-btn--gold"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="rbl-spinner rbl-spinner--dark" aria-hidden="true" />
                          <span>Verifying…</span>
                        </>
                      ) : (
                        <>
                          <span>Verify &amp; Continue</span>
                          <ArrowRight size={17} />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="rbl-otp-footer">
                    {timer > 0 ? (
                      <span className="rbl-timer">
                        <Clock size={14} />
                        Resend code in <strong>{timer}s</strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="rbl-resend-btn"
                        onClick={handleSendOtp}
                        disabled={loading}
                      >
                        <RotateCcw size={14} />
                        <span>Resend OTP</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="rbl-change-btn"
                      onClick={handleBack}
                    >
                      <ChevronLeft size={15} />
                      <span>Change email</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Compact mobile trust grid */}
              <div className="rbl-mobile-trust">
                {QUICK_TRUST.map((item) => {
                  const Icon = item.Icon;
                  return (
                    <div key={item.label} className="rbl-mobile-trust-item">
                      <Icon size={15} />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

/* Preserved helper exports for compatibility */
export function GridCard({ product, onAddToCart }) {
  return (
    <button
      type="button"
      onClick={() => onAddToCart && onAddToCart(product)}
      className="rbl-compat-card"
    >
      <ShoppingBag size={14} />
      <span>{product?.name}</span>
    </button>
  );
}

export function ListCard({ product, onAddToCart }) {
  return (
    <button
      type="button"
      onClick={() => onAddToCart && onAddToCart(product)}
      className="rbl-compat-card"
    >
      <ShoppingBag size={14} />
      <span>{product?.name}</span>
    </button>
  );
}
