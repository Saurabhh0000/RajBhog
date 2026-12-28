import toast from "react-hot-toast";

let redirecting = false;

export const DEACTIVATED_MSG =
  "Your delivery partner account has been deactivated. Please contact the store admin.";

function notifyServerLogout() {
  try {
    const base = import.meta.env.VITE_API_BASE_URL || "";
    if (base) {
      const signal =
        typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(5000)
          : undefined;
      fetch(`${base}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
        ...(signal ? { signal } : {}),
      }).catch(() => {});
    }
  } catch {
    // Ignore network errors during logout cleanup
  }
}

/**
 * Clears active login session keys while preserving device preferences
 * such as last-used sign-in method and visitor tracking key.
 */
export function clearAuthSession() {
  notifyServerLogout();
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("fullName");
    localStorage.removeItem("pendingCart");
    sessionStorage.removeItem("rb_just_logged_in");
    sessionStorage.removeItem("rb_loc_prompted");
  } catch {
    // Ignore storage errors
  }
}

/**
 * Immediately clears session, shows an error toast, and sends a deactivated
 * rider back to the login screen (guarded so concurrent requests only trigger once).
 */
export function forceLogoutDeactivated(message = DEACTIVATED_MSG) {
  if (redirecting) return;
  redirecting = true;

  notifyServerLogout();
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("pendingCart");
    sessionStorage.setItem("rb_deactivated_msg", message || DEACTIVATED_MSG);
  } catch {
    // Ignore storage errors
  }

  toast.error(message || DEACTIVATED_MSG, {
    id: "rider-deactivated",
    duration: 5000,
  });

  setTimeout(() => {
    window.location.href = "/login";
  }, 300);
}
