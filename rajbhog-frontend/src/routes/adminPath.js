// Centralized hidden admin portal base path.
// Override in .env with VITE_ADMIN_PATH=/your-custom-secret-path if desired.
const rawBase = import.meta.env.VITE_ADMIN_PATH || "/rb-mgmt-9x4k";

export const ADMIN_BASE = rawBase.startsWith("/")
  ? rawBase.replace(/\/+$/, "")
  : `/${rawBase.replace(/\/+$/, "")}`;

export function adminRoute(subPath = "") {
  const clean = String(subPath || "").replace(/^\/+/, "");
  return clean ? `${ADMIN_BASE}/${clean}` : ADMIN_BASE;
}

export function mapAdminLink(link) {
  if (!link || typeof link !== "string") return link;
  if (link === "/admin") return ADMIN_BASE;
  if (link.startsWith("/admin/")) {
    return `${ADMIN_BASE}${link.slice("/admin".length)}`;
  }
  return link;
}
