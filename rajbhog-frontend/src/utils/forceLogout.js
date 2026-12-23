import toast from "react-hot-toast";

let redirecting = false;

export const DEACTIVATED_MSG =
  "Your delivery partner account has been deactivated. Please contact the store admin.";

/**
 * Immediately clears session, shows an error toast, and sends a deactivated
 * rider back to the login screen (guarded so concurrent requests only trigger once).
 */
export function forceLogoutDeactivated(message = DEACTIVATED_MSG) {
  if (redirecting) return;
  redirecting = true;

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

  window.setTimeout(() => {
    window.location.replace("/login?reason=deactivated");
  }, 400);
}
