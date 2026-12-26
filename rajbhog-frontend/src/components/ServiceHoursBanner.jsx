import { useEffect, useState } from "react";
import { Clock, MoonStar } from "lucide-react";
import { getCachedPublic } from "../utils/publicDataCache";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import {
  formatServiceHoursRange,
  formatTime12h,
  isServiceOpenClient,
} from "../utils/serviceHours";

export default function ServiceHoursBanner() {
  const role = localStorage.getItem("role");
  const isVisibleRole = role !== "ADMIN" && role !== "DELIVERY_BOY";

  const [settings, setSettings] = useState(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!isVisibleRole) return undefined;
    let cancelled = false;

    const load = async () => {
      try {
        const res = await getCachedPublic("/api/settings/public");
        if (!cancelled && res?.data) {
          setSettings(res.data);
        }
      } catch {
        // Non-blocking
      }
    };

    load();
    const refreshTimer = setInterval(load, 30000);
    const clockTimer = setInterval(() => setTick((t) => t + 1), 30000);
    return () => {
      cancelled = true;
      clearInterval(refreshTimer);
      clearInterval(clockTimer);
    };
  }, [isVisibleRole]);

  useLiveUpdates(["SETTINGS_UPDATED"], (payload) => {
    if (!isVisibleRole || !payload) return;
    setSettings((prev) => ({ ...(prev || {}), ...payload }));
  });

  if (
    !isVisibleRole ||
    !settings ||
    settings.maintenanceMode ||
    settings.enforceServiceHours === false
  ) {
    return null;
  }

  const openNow = isServiceOpenClient(settings);
  const rangeLabel = formatServiceHoursRange(settings);
  const startLabel = formatTime12h(settings.serviceStartTime || "07:00", "7:00 AM");

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rb-hours-banner ${openNow ? "is-open" : "is-closed"}`}
    >
      <span className="rb-hours-icon" aria-hidden="true">
        {openNow ? <Clock size={13} /> : <MoonStar size={13} />}
      </span>
      <span className="rb-hours-text">
        {openNow ? (
          <>
            <strong>Service Available ({rangeLabel}):</strong> Store is open now —
            same-day local delivery active.
          </>
        ) : (
          <>
            <strong>Store Closed:</strong> Orders are accepted daily from{" "}
            <strong>{rangeLabel}</strong>. New orders will resume at {startLabel}.
          </>
        )}
      </span>
    </div>
  );
}
