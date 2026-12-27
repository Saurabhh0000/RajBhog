import { lazy, Suspense } from "react";
import toastLib, { Toaster, resolveValue } from "react-hot-toast";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import AppRoutes from "./routes/AppRoutes";

const CookieConsent = lazy(() => import("./components/CookieConsent"));

function ToastGlyph({ type }) {
  if (type === "success") {
    return (
      <span className="rbt-icon rbt-icon--success" aria-hidden="true">
        <CheckCircle2 size={16} strokeWidth={2.2} />
      </span>
    );
  }
  if (type === "error") {
    return (
      <span className="rbt-icon rbt-icon--error" aria-hidden="true">
        <AlertCircle size={16} strokeWidth={2.2} />
      </span>
    );
  }
  if (type === "loading") {
    return (
      <span className="rbt-icon rbt-icon--loading" aria-hidden="true">
        <span className="rbt-spinner" />
      </span>
    );
  }
  return (
    <span className="rbt-icon rbt-icon--info" aria-hidden="true">
      <Info size={16} strokeWidth={2.2} />
    </span>
  );
}

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        reverseOrder={false}
        gutter={10}
        containerClassName="rbt-container"
        toastOptions={{
          duration: 3600,
        }}
      >
        {(t) => (
          <div
            className={`rbt-toast ${t.visible ? "is-enter" : "is-exit"}`}
            role={t.type === "error" ? "alert" : "status"}
          >
            <ToastGlyph type={t.type} />
            <span className="rbt-message">
              {resolveValue(t.message, t)}
            </span>
            {t.type !== "loading" && (
              <button
                type="button"
                className="rbt-close"
                onClick={() => toastLib.dismiss(t.id)}
                aria-label="Dismiss notification"
              >
                <X size={14} strokeWidth={2.2} />
              </button>
            )}
          </div>
        )}
      </Toaster>
      <AppRoutes />
      <Suspense fallback={null}>
        <CookieConsent />
      </Suspense>
    </>
  );
}
