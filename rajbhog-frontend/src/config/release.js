/* global __APP_VERSION__, __APP_COMMIT__, __APP_BUILD_TIME__ */

export const APP_SEMVER =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "2.4.0";

export const APP_COMMIT =
  typeof __APP_COMMIT__ !== "undefined" ? __APP_COMMIT__ : "local";

export const APP_BUILD_TIME =
  typeof __APP_BUILD_TIME__ !== "undefined"
    ? __APP_BUILD_TIME__
    : new Date().toISOString();

export const APP_VERSION = `v${APP_SEMVER}`;
export const APP_VERSION_FULL =
  APP_COMMIT && APP_COMMIT !== "local"
    ? `v${APP_SEMVER} (${APP_COMMIT})`
    : `v${APP_SEMVER}`;

export const APP_BUILD_TITLE = (() => {
  try {
    const formatted = new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(APP_BUILD_TIME));
    return `Version ${APP_VERSION_FULL} · Built ${formatted} IST`;
  } catch {
    return `Version ${APP_VERSION_FULL}`;
  }
})();
