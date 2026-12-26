import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { getCachedPublic } from "../utils/publicDataCache";
import { useLiveUpdates } from "../hooks/useLiveUpdates";

export default function MaintenanceBanner() {
  const role = localStorage.getItem("role");
  const [settings, setSettings] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  const isVisibleRole = role !== "ADMIN" && role !== "DELIVERY_BOY";

  useEffect(() => {
    if (!isVisibleRole) return;
    let cancelled = false;

    const loadSettings = async () => {
      try {
        const res = await getCachedPublic("/api/settings/public");
        if (!cancelled && res?.data) {
          setSettings(res.data);
        }
      } catch {
        // Non-blocking banner fetch
      }
    };

    loadSettings();
    const timer = setInterval(loadSettings, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isVisibleRole]);

  useLiveUpdates(["SETTINGS_UPDATED"], (payload) => {
    if (!isVisibleRole || !payload) return;
    setSettings((prev) => ({ ...(prev || {}), ...payload }));
    if (payload.maintenanceMode) {
      setDismissed(false);
    }
  });

  if (!isVisibleRole || !settings?.maintenanceMode || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="rb-maintenance-banner"
    >
      <span className="rb-maintenance-icon" aria-hidden="true">
        <AlertTriangle size={14} />
      </span>
      <span className="rb-maintenance-text">
        <strong>Store Maintenance Mode:</strong> New orders are temporarily
        paused while we update our shelves. You can still browse products and
        track existing orders.
        {settings.phone ? ` · Need help? Call ${settings.phone}` : ""}
      </span>
      <button
        type="button"
        className="rb-maintenance-close"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss maintenance banner"
      >
        <X size={13} />
      </button>
    </div>
  );
}
