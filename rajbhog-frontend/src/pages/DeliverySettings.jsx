import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Bike,
  Building2,
  MapPin,
  Navigation,
  PhoneCall,
  Save,
  ShieldAlert,
  Sparkles,
  User,
} from "lucide-react";
import {
  fetchRiderSettings,
  updateRiderLocation,
  updateRiderSettings,
} from "../api/delivery/deliveryApi";
import PageLoader from "../components/PageLoader";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/DeliveryDashboard.css";

const VEHICLE_TYPES = ["BIKE", "SCOOTER", "EV", "BICYCLE", "VAN"];

function fmtTime(val) {
  if (!val) return "Not synced yet";
  const str = String(val).trim();
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(str);
  const d = new Date(hasZone ? str : `${str}Z`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function DeliverySettings() {
  const outlet = useOutletContext() || {};
  const { setRiderProfile, onToggleDuty, dutyBusy } = outlet;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    vehicleType: "BIKE",
    vehicleNumber: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    bankAccountHolder: "",
    bankName: "",
    bankAccountNumber: "",
    bankIfsc: "",
    upiId: "",
  });

  useEffect(() => {
    let active = true;
    fetchRiderSettings()
      .then((res) => {
        if (!active) return;
        const d = res.data || {};
        setProfile(d);
        setForm({
          fullName: d.fullName || "",
          phone: d.phone || "",
          vehicleType: d.vehicleType || "BIKE",
          vehicleNumber: d.vehicleNumber || "",
          emergencyContactName: d.emergencyContactName || "",
          emergencyContactPhone: d.emergencyContactPhone || "",
          bankAccountHolder: d.bankAccountHolder || "",
          bankName: d.bankName || "",
          bankAccountNumber: d.bankAccountNumber || "",
          bankIfsc: d.bankIfsc || "",
          upiId: d.upiId || "",
        });
      })
      .catch((err) => {
        if (active) {
          toast.error(getErrorMessage(err, "Unable to load rider settings"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      toast.error("Full name is required");
      return;
    }
    setSaving(true);
    try {
      const res = await updateRiderSettings(form);
      setProfile(res.data || null);
      if (setRiderProfile) setRiderProfile(res.data || null);
      toast.success("Delivery partner settings saved!");
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to save settings"));
    } finally {
      setSaving(false);
    }
  };

  const handleShareLocationNow = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported in this browser");
      return;
    }
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await updateRiderLocation(
            pos.coords.latitude,
            pos.coords.longitude,
          );
          setProfile(res.data || null);
          if (setRiderProfile) setRiderProfile(res.data || null);
          toast.success("Live GPS location updated!");
        } catch (err) {
          toast.error(getErrorMessage(err, "Failed to sync GPS location"));
        } finally {
          setLocBusy(false);
        }
      },
      () => {
        toast.error(
          "Location permission denied. Enable GPS access in browser settings.",
        );
        setLocBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const setField = (key) => (e) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const inputStyle = {
    width: "100%",
    height: 42,
    padding: "0 13px",
    borderRadius: 12,
    border: "1px solid #eadfce",
    background: "#fcf8f2",
    color: "#1e0d12",
    fontFamily: "inherit",
    fontSize: "0.86rem",
    outline: "none",
    boxShadow: "none",
  };

  const labelStyle = {
    fontSize: "0.73rem",
    fontWeight: 800,
    color: "#4a3a3f",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    marginBottom: 5,
    display: "block",
  };

  return (
    <div className="rdb-page">
      <div className="rdb-container">
        <header className="rdb-hero">
          <div>
            <span className="rdb-eyebrow">
              <Sparkles size={11} />
              <span>Partner Preferences</span>
            </span>
            <h1 className="rdb-title">
              Rider <em>Settings</em>
            </h1>
            <p className="rdb-sub">
              Update your vehicle, bank/UPI payout info, emergency contact, and
              live GPS location sharing.
            </p>
          </div>
          <div className="rdb-hero-right">
            {typeof onToggleDuty === "function" && (
              <button
                type="button"
                className="rdb-btn-ghost"
                disabled={dutyBusy}
                onClick={onToggleDuty}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: profile?.onDuty ? "#4ade80" : "#cbd5e1",
                  }}
                />
                <span>
                  {profile?.onDuty ? "On Duty · Tap to Go Offline" : "Offline · Go On Duty"}
                </span>
              </button>
            )}
          </div>
        </header>

        {loading ? (
          <PageLoader message="Loading your profile & settings…" />
        ) : (
          <>
            {/* LIVE GPS TRACKER */}
            <section className="rdb-card">
              <div className="rdb-card-head">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="rdb-kpi-ico tone-green">
                    <Navigation size={18} />
                  </span>
                  <div>
                    <h2
                      style={{
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontSize: "1.45rem",
                        fontWeight: 700,
                      }}
                    >
                      Live GPS Location Sharing
                    </h2>
                    <p style={{ fontSize: "0.78rem", color: "#766267" }}>
                      Shared with customers while orders are Out for Delivery or
                      out for return pickup. Last update:{" "}
                      <strong>{fmtTime(profile?.lastLocationAt)}</strong>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="rdb-act-btn is-primary"
                  style={{ flex: "none", minHeight: 38 }}
                  onClick={handleShareLocationNow}
                  disabled={locBusy}
                >
                  <MapPin size={14} />
                  <span>{locBusy ? "Locating…" : "Update Location Now"}</span>
                </button>
              </div>

              {profile?.currentLatitude != null &&
                profile?.currentLongitude != null && (
                  <div
                    style={{
                      width: "100%",
                      height: 220,
                      borderRadius: 16,
                      overflow: "hidden",
                      border: "1px solid #eadfce",
                    }}
                  >
                    <iframe
                      title="My Live GPS Position"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      loading="lazy"
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                        profile.currentLongitude - 0.012
                      }%2C${profile.currentLatitude - 0.008}%2C${
                        profile.currentLongitude + 0.012
                      }%2C${profile.currentLatitude + 0.008}&layer=mapnik&marker=${
                        profile.currentLatitude
                      }%2C${profile.currentLongitude}`}
                    />
                  </div>
                )}
            </section>

            {/* PROFILE, VEHICLE, BANK, EMERGENCY FORM */}
            <form
              onSubmit={handleSave}
              style={{ display: "flex", flexDirection: "column", gap: 16 }}
            >
              {/* Personal Info */}
              <section className="rdb-card">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="rdb-kpi-ico tone-amber">
                    <User size={18} />
                  </span>
                  <h2
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontSize: "1.45rem",
                      fontWeight: 700,
                    }}
                  >
                    Personal Details
                  </h2>
                </div>
                <div className="rdb-grid">
                  <div>
                    <label style={labelStyle}>Full Name</label>
                    <input
                      style={inputStyle}
                      value={form.fullName}
                      onChange={setField("fullName")}
                      required
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Mobile Number</label>
                    <input
                      style={inputStyle}
                      value={form.phone}
                      onChange={setField("phone")}
                      placeholder="10-digit mobile number"
                      maxLength={15}
                    />
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={labelStyle}>Login Email (read-only)</label>
                    <input
                      style={{ ...inputStyle, opacity: 0.7 }}
                      value={profile?.email || ""}
                      disabled
                    />
                  </div>
                </div>
              </section>

              {/* Vehicle Details */}
              <section className="rdb-card">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="rdb-kpi-ico tone-sky">
                    <Bike size={18} />
                  </span>
                  <h2
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontSize: "1.45rem",
                      fontWeight: 700,
                    }}
                  >
                    Vehicle Details
                  </h2>
                </div>
                <div className="rdb-grid">
                  <div>
                    <label style={labelStyle}>Vehicle Type</label>
                    <select
                      style={inputStyle}
                      value={form.vehicleType}
                      onChange={setField("vehicleType")}
                    >
                      {VEHICLE_TYPES.map((vt) => (
                        <option key={vt} value={vt}>
                          {vt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Registration Number</label>
                    <input
                      style={inputStyle}
                      value={form.vehicleNumber}
                      onChange={setField("vehicleNumber")}
                      placeholder="e.g. BR-24-AB-1234"
                    />
                  </div>
                </div>
              </section>

              {/* Bank & UPI Payout Info */}
              <section className="rdb-card">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="rdb-kpi-ico tone-green">
                    <Building2 size={18} />
                  </span>
                  <h2
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontSize: "1.45rem",
                      fontWeight: 700,
                    }}
                  >
                    Salary Bank &amp; UPI Details
                  </h2>
                </div>
                <div className="rdb-grid">
                  <div>
                    <label style={labelStyle}>Account Holder Name</label>
                    <input
                      style={inputStyle}
                      value={form.bankAccountHolder}
                      onChange={setField("bankAccountHolder")}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Bank Name</label>
                    <input
                      style={inputStyle}
                      value={form.bankName}
                      onChange={setField("bankName")}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Account Number</label>
                    <input
                      style={inputStyle}
                      value={form.bankAccountNumber}
                      onChange={setField("bankAccountNumber")}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>IFSC Code</label>
                    <input
                      style={inputStyle}
                      value={form.bankIfsc}
                      onChange={setField("bankIfsc")}
                    />
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={labelStyle}>UPI ID (PhonePe / GPay / Paytm)</label>
                    <input
                      style={inputStyle}
                      value={form.upiId}
                      onChange={setField("upiId")}
                      placeholder="e.g. name@ybl"
                    />
                  </div>
                </div>
              </section>

              {/* Emergency Contact */}
              <section className="rdb-card">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    className="rdb-kpi-ico"
                    style={{ background: "#fff1f2", color: "#be123c" }}
                  >
                    <ShieldAlert size={18} />
                  </span>
                  <h2
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontSize: "1.45rem",
                      fontWeight: 700,
                    }}
                  >
                    Emergency &amp; Safety Contact
                  </h2>
                </div>
                <div className="rdb-grid">
                  <div>
                    <label style={labelStyle}>Contact Name</label>
                    <input
                      style={inputStyle}
                      value={form.emergencyContactName}
                      onChange={setField("emergencyContactName")}
                      placeholder="Family / friend name"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Contact Phone</label>
                    <input
                      style={inputStyle}
                      value={form.emergencyContactPhone}
                      onChange={setField("emergencyContactPhone")}
                      placeholder="10-digit phone number"
                    />
                  </div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  <a href="tel:+919876543210" className="rdb-icon-action">
                    <PhoneCall size={13} />
                    <span>Call Store Manager</span>
                  </a>
                  <a
                    href="tel:112"
                    className="rdb-icon-action"
                    style={{ color: "#be123c", borderColor: "#fecdd3" }}
                  >
                    <ShieldAlert size={13} />
                    <span>Emergency SOS (112)</span>
                  </a>
                </div>
              </section>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="submit"
                  className="rdb-act-btn is-primary"
                  style={{ flex: "none", padding: "0 28px" }}
                  disabled={saving}
                >
                  <Save size={15} />
                  <span>{saving ? "Saving…" : "Save All Settings"}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
