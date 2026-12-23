export function formatTime12h(hhmm, fallback = "7:00 AM") {
  if (!hhmm || typeof hhmm !== "string" || !hhmm.includes(":")) {
    return fallback;
  }
  const [hRaw, mRaw] = hhmm.trim().split(":");
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatServiceHoursRange(settings) {
  const start = formatTime12h(settings?.serviceStartTime || "07:00", "7:00 AM");
  const end = formatTime12h(settings?.serviceEndTime || "21:30", "9:30 PM");
  return `${start} – ${end}`;
}

export function isServiceOpenClient(settings) {
  if (!settings || settings.enforceServiceHours === false) {
    return true;
  }
  const startStr = settings.serviceStartTime || "07:00";
  const endStr = settings.serviceEndTime || "21:30";
  const [sh, sm] = startStr.split(":").map(Number);
  const [eh, em] = endStr.split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) {
    return settings.serviceOpenNow !== false;
  }

  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const nowMins = hour * 60 + minute;
    const startMins = sh * 60 + sm;
    const endMins = eh * 60 + em;
    if (endMins >= startMins) {
      return nowMins >= startMins && nowMins <= endMins;
    }
    return nowMins >= startMins || nowMins <= endMins;
  } catch {
    return settings.serviceOpenNow !== false;
  }
}
