import { Navigate } from "react-router-dom";

function parseJwtPayload(token) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export default function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem("token");
  const storedRole = localStorage.getItem("role");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const payload = parseJwtPayload(token);
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (!payload || (payload.exp && payload.exp < nowSeconds)) {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    return <Navigate to="/login" replace />;
  }

  // Trust the signed JWT payload role over mutable localStorage("role")
  const tokenRole = String(payload.role || "")
    .replace(/^ROLE_/, "")
    .toUpperCase();

  if (!tokenRole || (storedRole && storedRole !== tokenRole)) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(tokenRole)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
