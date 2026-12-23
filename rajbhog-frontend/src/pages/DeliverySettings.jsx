import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Bike,
  Building2,
  IdCard,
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
import AdminSelect from "../components/AdminSelect";
import { getErrorMessage } from "../utils/getErrorMessage";
import {
  firstError,
  validateBankAccount,
  validateDrivingLicense,
  validateIfsc,
  validateName,
  validatePhone,
  validateUpi,
  validateVehicleNumber,
} from "../utils/validators";
import "../styles/DeliveryDashboard.css";

const VEHICLE_OPTIONS = [
  { value: "BIKE", label: "Bike / Motorcycle" },
  { value: "SCOOTER", label: "Scooter" },
  { value: "EV", label: "Electric Vehicle (EV)" },
  { value: "BICYCLE", label: "Bicycle" },
  { value: "VAN", label: "Delivery Van" },
];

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
    drivingLicenseNumber: "",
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
          drivingLicenseNumber: d.drivingLicenseNumber || "",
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
    const isBicycle = form.vehicleType === "BICYCLE";
    const errs = {
      fullName: validateName(form.fullName, { label: "Full name", required: true }),
      phone: validatePhone(form.phone, { label: "Mobile number", required: false, strictIndian: true }),
      vehicleNumber: isBicycle
        ? ""
        : validateVehicleNumber(form.vehicleNumber, { required: false }),
      drivingLicenseNumber: isBicycle
        ? ""
        : validateDrivingLicense(form.drivingLicenseNumber, { required: false }),
      bankAccountNumber: validateBankAccount(form.bankAccountNumber, { required: false }),
      bankIfsc: validateIfsc(form.bankIfsc, { required: false }),
      upiId: validateUpi(form.upiId, { required: false }),
      emergencyContactPhone: validatePhone(form.emergencyContactPhone, {
        label: "Emergency contact phone",
        required: false,
        strictIndian: true,
      }),
    };
    const first = firstError(errs);
    if (first) {
      toast.error(first);
      return;
    }
    setSaving(true);
    try {
      const res = await updateRiderSettings({
        ...form,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        vehicleNumber: form.vehicleNumber.trim().toUpperCase(),
        drivingLicenseNumber: form.drivingLicenseNumber.trim().toUpperCase(),
        bankIfsc: form.bankIfsc.trim().toUpperCase(),
        bankAccountNumber: form.bankAccountNumber.trim().replace(/\s+/g, ""),
        upiId: form.upiId.trim(),
        emergencyContactName: form.emergencyContactName.trim(),
        emergencyContactPhone: form.emergencyContactPhone.trim(),
      });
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
              noValidate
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
                  <div className="rdb-field">
                    <label>Full Name</label>
                    <input
                      value={form.fullName}
                      onChange={setField("fullName")}
                      required
                    />
                  </div>
                  <div className="rdb-field">
                    <label>Mobile Number</label>
                    <input
                      value={form.phone}
                      onChange={setField("phone")}
                      placeholder="10-digit mobile number"
                      maxLength={15}
                    />
                  </div>
                  <div className="rdb-field rdb-span-all">
                    <label>Login Email (read-only)</label>
                    <input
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
                    Vehicle &amp; License Details
                  </h2>
                </div>
                <div className="rdb-grid">
                  <div className="rdb-field">
                    <label>Vehicle Type</label>
                    <AdminSelect
                      icon={Bike}
                      value={form.vehicleType}
                      options={VEHICLE_OPTIONS}
                      fullWidth
                      ariaLabel="Select vehicle type"
                      onChange={(val) =>
                        setForm((prev) => ({ ...prev, vehicleType: val }))
                      }
                    />
                  </div>
                  <div className="rdb-field">
                    <label>Vehicle Number</label>
                    <input
                      value={form.vehicleNumber}
                      onChange={setField("vehicleNumber")}
                      placeholder="e.g. BR-24-AB-1234"
                    />
                  </div>
                  <div className="rdb-field rdb-span-all">
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <IdCard size={14} style={{ color: "#6d1431" }} />
                      <span>Driving License Number</span>
                    </label>
                    <input
                      value={form.drivingLicenseNumber}
                      onChange={setField("drivingLicenseNumber")}
                      placeholder="e.g. BR2420220012345"
                    />
                    <span className="rdb-field-hint">
                      Required for verified rider compliance (leave blank if using a bicycle).
                    </span>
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
                  <div className="rdb-field">
                    <label>Account Holder Name</label>
                    <input
                      value={form.bankAccountHolder}
                      onChange={setField("bankAccountHolder")}
                    />
                  </div>
                  <div className="rdb-field">
                    <label>Bank Name</label>
                    <input
                      value={form.bankName}
                      onChange={setField("bankName")}
                    />
                  </div>
                  <div className="rdb-field">
                    <label>Account Number</label>
                    <input
                      value={form.bankAccountNumber}
                      onChange={setField("bankAccountNumber")}
                    />
                  </div>
                  <div className="rdb-field">
                    <label>IFSC Code</label>
                    <input
                      value={form.bankIfsc}
                      onChange={setField("bankIfsc")}
                    />
                  </div>
                  <div className="rdb-field rdb-span-all">
                    <label>UPI ID (PhonePe / GPay / Paytm)</label>
                    <input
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
                  <div className="rdb-field">
                    <label>Contact Name</label>
                    <input
                      value={form.emergencyContactName}
                      onChange={setField("emergencyContactName")}
                      placeholder="Family / friend name"
                    />
                  </div>
                  <div className="rdb-field">
                    <label>Contact Phone</label>
                    <input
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
