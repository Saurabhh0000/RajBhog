import { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Bike,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  IdCard,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldAlert,
  Star,
  Truck,
  User,
  X,
  XCircle,
} from "lucide-react";

function fmtDate(val) {
  if (!val) return "—";
  const str = String(val).trim();
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(str);
  const d = new Date(hasZone ? str : `${str}Z`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function fmtDateTime(val) {
  if (!val) return "Not synced yet";
  const str = String(val).trim();
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(str);
  const d = new Date(hasZone ? str : `${str}Z`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function initials(name = "R") {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || "")
    .join("")
    .toUpperCase() || "R";
}

export default function RiderDetailsModal({ rider, onClose }) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (!rider) return null;

  const hasCoords =
    typeof rider.currentLatitude === "number" &&
    typeof rider.currentLongitude === "number";
  const mapUrl = hasCoords
    ? `https://www.google.com/maps?q=${rider.currentLatitude},${rider.currentLongitude}`
    : "";
  const osmEmbedUrl = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${rider.currentLongitude - 0.01},${rider.currentLatitude - 0.008},${rider.currentLongitude + 0.01},${rider.currentLatitude + 0.008}&layer=mapnik&marker=${rider.currentLatitude},${rider.currentLongitude}`
    : "";

  const sectionCard = {
    background: "#fcf8f2",
    border: "1px solid #eadfce",
    borderRadius: 14,
    padding: "14px 16px",
    display: "flex",
    flexDirection: "column",
    gap: 10,
  };

  const sectionTitle = {
    display: "flex",
    alignItems: "center",
    gap: 7,
    fontSize: "0.74rem",
    fontWeight: 800,
    letterSpacing: "0.07em",
    textTransform: "uppercase",
    color: "#6d1431",
  };

  const fieldLabel = {
    fontSize: "0.69rem",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    color: "#766267",
  };

  const fieldValue = {
    fontSize: "0.88rem",
    fontWeight: 700,
    color: "#1e0d12",
    wordBreak: "break-word",
  };

  const miniStat = {
    background: "#ffffff",
    border: "1px solid #efe4d5",
    borderRadius: 12,
    padding: "10px 12px",
    display: "flex",
    flexDirection: "column",
    gap: 2,
  };

  return createPortal(
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Details for ${rider.fullName}`}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1400,
        background: "rgba(18, 4, 10, 0.68)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 740,
          maxHeight: "90vh",
          borderRadius: 22,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          background: "#ffffff",
          border: "1px solid rgba(212, 150, 26, 0.35)",
          boxShadow: "0 30px 70px -18px rgba(10, 2, 6, 0.6)",
          fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Solid Royal Maroon Branded Header */}
        <div
          style={{
            flexShrink: 0,
            padding: "18px 22px",
            background: "linear-gradient(135deg, #4c0d21 0%, #6d1431 100%)",
            borderBottom: "3px solid #d4961a",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
            <span
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: "linear-gradient(135deg, #f4c430 0%, #d4961a 100%)",
                color: "#2b0714",
                fontWeight: 900,
                fontSize: "1.05rem",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                boxShadow: "0 6px 16px -6px rgba(0,0,0,0.4)",
              }}
            >
              {initials(rider.fullName)}
            </span>
            <div style={{ minWidth: 0 }}>
              <h3
                style={{
                  margin: 0,
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: "1.6rem",
                  fontWeight: 700,
                  lineHeight: 1.15,
                  color: "#ffffff",
                }}
              >
                {rider.fullName}
              </h3>
              <div
                style={{
                  marginTop: 4,
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 6,
                }}
              >
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "rgba(255,255,255,0.16)",
                    color: "#fde68a",
                  }}
                >
                  RB-RIDER-{String(rider.id || 0).padStart(3, "0")}
                </span>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 800,
                    padding: "2px 9px",
                    borderRadius: 999,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: rider.active ? "#dcfce7" : "#ffe4e6",
                    color: rider.active ? "#15803d" : "#be123c",
                  }}
                >
                  {rider.active ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                  {rider.active ? "Active" : "Inactive"}
                </span>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 800,
                    padding: "2px 9px",
                    borderRadius: 999,
                    background: rider.onDuty ? "#fef3c7" : "rgba(255,255,255,0.14)",
                    color: rider.onDuty ? "#92400e" : "#f3e8ec",
                  }}
                >
                  {rider.onDuty ? "● On Duty" : "○ Offline"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close rider details"
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              border: "1px solid rgba(255, 255, 255, 0.28)",
              background: "rgba(255, 255, 255, 0.12)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Scrollable Body — ALL non-payment rider details */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            background: "#ffffff",
          }}
        >
          {/* Personal & Contact Info */}
          <div style={sectionCard}>
            <div style={sectionTitle}>
              <User size={14} style={{ flexShrink: 0 }} />
              <span>Personal &amp; Contact Information</span>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "14px 24px",
                alignItems: "flex-start",
              }}
            >
              <div style={{ flex: "1.6 1 250px", minWidth: 0 }}>
                <div style={fieldLabel}>Email Address</div>
                <div
                  style={{
                    ...fieldValue,
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    marginTop: 4,
                    wordBreak: "normal",
                    overflowWrap: "anywhere",
                  }}
                >
                  <Mail size={14} color="#6d1431" style={{ flexShrink: 0 }} />
                  <span>{rider.email || "—"}</span>
                </div>
              </div>
              <div style={{ flex: "1 1 135px", minWidth: 0 }}>
                <div style={fieldLabel}>Mobile Number</div>
                <div
                  style={{
                    ...fieldValue,
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    marginTop: 4,
                    whiteSpace: "nowrap",
                  }}
                >
                  <Phone size={14} color="#6d1431" style={{ flexShrink: 0 }} />
                  {rider.phone ? (
                    <a
                      href={`tel:${rider.phone}`}
                      style={{ color: "#1e0d12", textDecoration: "none" }}
                    >
                      {rider.phone}
                    </a>
                  ) : (
                    <span>Not added</span>
                  )}
                </div>
              </div>
              <div style={{ flex: "0.9 1 125px", minWidth: 0 }}>
                <div style={fieldLabel}>Joined Store</div>
                <div
                  style={{
                    ...fieldValue,
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    marginTop: 4,
                    whiteSpace: "nowrap",
                  }}
                >
                  <Calendar size={14} color="#6d1431" style={{ flexShrink: 0 }} />
                  <span>{fmtDate(rider.createdAt)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Vehicle & Driving Compliance */}
          <div style={sectionCard}>
            <div style={sectionTitle}>
              <Bike size={14} style={{ flexShrink: 0 }} />
              <span>Vehicle &amp; License Details</span>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "14px 24px",
                alignItems: "flex-start",
              }}
            >
              <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                <div style={fieldLabel}>Vehicle Type</div>
                <div style={{ ...fieldValue, marginTop: 4 }}>
                  {rider.vehicleType ? rider.vehicleType.replace(/_/g, " ") : "Not specified"}
                </div>
              </div>
              <div style={{ flex: "1 1 150px", minWidth: 0 }}>
                <div style={fieldLabel}>Vehicle Number</div>
                <div style={{ ...fieldValue, fontFamily: "ui-monospace, monospace", marginTop: 4, whiteSpace: "nowrap" }}>
                  {rider.vehicleNumber || "Not added"}
                </div>
              </div>
              <div style={{ flex: "1.3 1 190px", minWidth: 0 }}>
                <div style={fieldLabel}>Driving License Number</div>
                <div
                  style={{
                    ...fieldValue,
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    fontFamily: "ui-monospace, monospace",
                    marginTop: 4,
                    whiteSpace: "nowrap",
                  }}
                >
                  <IdCard size={14} color="#6d1431" style={{ flexShrink: 0 }} />
                  <span>{rider.drivingLicenseNumber || "Not added"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Workload, Ratings & Attendance (NO salary/payment info) */}
          <div style={sectionCard}>
            <div style={sectionTitle}>
              <Truck size={14} />
              <span>Deliveries, Rating &amp; 8-Hour Attendance</span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                gap: 9,
              }}
            >
              <div style={miniStat}>
                <span style={fieldLabel}>Active</span>
                <strong style={{ fontSize: "1.18rem", color: "#6d1431", display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Package size={14} /> {rider.activeDeliveries || 0}
                </strong>
              </div>
              <div style={miniStat}>
                <span style={fieldLabel}>Completed</span>
                <strong style={{ fontSize: "1.18rem", color: "#15803d" }}>
                  {rider.completedDeliveries || 0}
                </strong>
              </div>
              <div style={miniStat}>
                <span style={fieldLabel}>This Month</span>
                <strong style={{ fontSize: "1.18rem", color: "#1e0d12" }}>
                  {rider.deliveredThisMonth || 0}
                </strong>
              </div>
              <div style={miniStat}>
                <span style={fieldLabel}>Pickups / QC</span>
                <strong style={{ fontSize: "1.18rem", color: "#0369a1" }}>
                  {rider.pendingPickups || 0} / {rider.qcCompleted || 0}
                </strong>
              </div>
              <div style={miniStat}>
                <span style={fieldLabel}>Customer Rating</span>
                <strong style={{ fontSize: "1.08rem", color: "#b87b0e", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Star size={14} fill={rider.ratingCount > 0 ? "#f4c430" : "none"} />
                  {rider.ratingCount > 0 ? `${rider.averageRating} (${rider.ratingCount})` : "N/A"}
                </strong>
              </div>
              <div style={miniStat}>
                <span style={fieldLabel}>Attendance</span>
                <strong style={{ fontSize: "1.05rem", color: "#15803d" }}>
                  {rider.attendancePercent ?? 0}%
                </strong>
                <span style={{ fontSize: "0.68rem", color: "#766267", fontWeight: 700 }}>
                  {rider.fullDaysThisMonth || 0}F · {rider.halfDaysThisMonth || 0}H · {rider.absentDaysThisMonth || 0}A
                </span>
              </div>
            </div>
          </div>

          {/* Emergency Contact */}
          <div style={sectionCard}>
            <div style={sectionTitle}>
              <ShieldAlert size={14} />
              <span>Emergency &amp; Safety Contact</span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: 12,
              }}
            >
              <div>
                <div style={fieldLabel}>Contact Name</div>
                <div style={{ ...fieldValue, marginTop: 2 }}>
                  {rider.emergencyContactName || "Not added"}
                </div>
              </div>
              <div>
                <div style={fieldLabel}>Contact Phone</div>
                <div style={{ ...fieldValue, marginTop: 2 }}>
                  {rider.emergencyContactPhone ? (
                    <a
                      href={`tel:${rider.emergencyContactPhone}`}
                      style={{ color: "#be123c", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5 }}
                    >
                      <Phone size={13} />
                      <span>{rider.emergencyContactPhone}</span>
                    </a>
                  ) : (
                    "Not added"
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Live GPS Location */}
          <div style={sectionCard}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <div style={sectionTitle}>
                <MapPin size={14} />
                <span>Live GPS Location</span>
              </div>
              {hasCoords && (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    color: "#6d1431",
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "#ffffff",
                    border: "1px solid #eadfce",
                  }}
                >
                  <ExternalLink size={12} /> Open in Google Maps
                </a>
              )}
            </div>

            {hasCoords ? (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", fontSize: "0.8rem", color: "#5e494f" }}>
                  <span>
                    Coordinates:{" "}
                    <strong style={{ color: "#1e0d12", fontFamily: "ui-monospace, monospace" }}>
                      {rider.currentLatitude.toFixed(5)}, {rider.currentLongitude.toFixed(5)}
                    </strong>
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Clock size={12} color="#6d1431" />
                    Last synced: <strong>{fmtDateTime(rider.lastLocationAt)}</strong>
                  </span>
                </div>
                <iframe
                  title={`Live location of ${rider.fullName}`}
                  src={osmEmbedUrl}
                  style={{
                    width: "100%",
                    height: 190,
                    border: "1px solid #eadfce",
                    borderRadius: 12,
                    background: "#efe8de",
                  }}
                  loading="lazy"
                />
              </>
            ) : (
              <p style={{ margin: 0, fontSize: "0.82rem", color: "#766267" }}>
                No live GPS coordinates synced yet. The rider&rsquo;s live location
                appears here automatically once they go On Duty.
              </p>
            )}
          </div>
        </div>

        {/* Crisp Footer */}
        <div
          style={{
            flexShrink: 0,
            padding: "12px 20px",
            background: "#fcf8f2",
            borderTop: "1px solid #eadfce",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              height: 38,
              padding: "0 20px",
              borderRadius: 999,
              border: "none",
              background: "linear-gradient(135deg, #4c0d21 0%, #6d1431 100%)",
              color: "#fde68a",
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
