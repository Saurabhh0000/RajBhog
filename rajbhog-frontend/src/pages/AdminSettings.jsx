import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Bell,
  CloudCheck,
  Loader2,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import {
  fetchAdminSettings,
  updateAdminSettings,
} from "../api/admin/adminSettingsApi";
import PageLoader from "../components/PageLoader";
import { getErrorMessage } from "../utils/getErrorMessage";
import { clearAuthSession } from "../utils/forceLogout";
import {
  firstError,
  validateEmail,
  validateNumber,
  validatePhone,
  validateText,
} from "../utils/validators";
import { isServiceOpenClient, formatServiceHoursRange } from "../utils/serviceHours";
import "../styles/AdminConsole.css";

const DEFAULT_SETTINGS = {
  storeName: "RAJBHOG",
  tagline: "जो भी खाए, दोस्त बन जाए",
  supportEmail: "rajbhogstore@gmail.com",
  phone: "+91 98765 43210",
  address: "Nokha, Sasaram, Rohtas, Bihar — 802215",
  hours: "Open daily · 7:00 AM – 9:30 PM",

  freeDeliveryThreshold: 499,
  deliveryFee: 30,
  deliveryWindow: "Same-day local delivery (2–4 hrs)",
  enableCod: true,
  enableOnline: true,
  maintenanceMode: false,
  enforceServiceHours: true,
  serviceStartTime: "07:00",
  serviceEndTime: "21:30",

  notifyOrders: true,
  notifyReturns: true,
  notifyContacts: true,
  lowStockThreshold: 5,
};

const TABS = [
  { key: "store", label: "Store Profile", icon: Store },
  { key: "delivery", label: "Delivery & Payments", icon: Truck },
  { key: "alerts", label: "Alerts & Inventory", icon: Bell },
  { key: "security", label: "Admin Session", icon: ShieldCheck },
];

export default function AdminSettings() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("store");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [meta, setMeta] = useState({ updatedAt: null, updatedBy: null });
  const [errors, setErrors] = useState({});
  const role = localStorage.getItem("role") || "ADMIN";

  useEffect(() => {
    let active = true;
    fetchAdminSettings()
      .then((res) => {
        if (!active || !res.data) return;
        const d = res.data;
        setSettings({
          storeName: d.storeName ?? DEFAULT_SETTINGS.storeName,
          tagline: d.tagline ?? DEFAULT_SETTINGS.tagline,
          supportEmail: d.supportEmail ?? DEFAULT_SETTINGS.supportEmail,
          phone: d.phone ?? DEFAULT_SETTINGS.phone,
          address: d.address ?? DEFAULT_SETTINGS.address,
          hours: d.hours ?? DEFAULT_SETTINGS.hours,
          freeDeliveryThreshold:
            d.freeDeliveryThreshold ?? DEFAULT_SETTINGS.freeDeliveryThreshold,
          deliveryFee: d.deliveryFee ?? DEFAULT_SETTINGS.deliveryFee,
          deliveryWindow: d.deliveryWindow ?? DEFAULT_SETTINGS.deliveryWindow,
          enableCod: Boolean(d.enableCod),
          enableOnline: Boolean(d.enableOnline),
          maintenanceMode: Boolean(d.maintenanceMode),
          enforceServiceHours:
            d.enforceServiceHours === undefined
              ? true
              : Boolean(d.enforceServiceHours),
          serviceStartTime: d.serviceStartTime || "07:00",
          serviceEndTime: d.serviceEndTime || "21:30",
          notifyOrders: Boolean(d.notifyOrders),
          notifyReturns: Boolean(d.notifyReturns),
          notifyContacts: Boolean(d.notifyContacts),
          lowStockThreshold:
            d.lowStockThreshold ?? DEFAULT_SETTINGS.lowStockThreshold,
        });
        setMeta({
          updatedAt: d.updatedAt || null,
          updatedBy: d.updatedBy || null,
        });
      })
      .catch(() => {
        if (active) toast.error("Failed to load settings from server");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    setDirty(true);
    const keys = Object.keys(patch);
    if (keys.some((k) => errors[k])) {
      setErrors((prev) => {
        const next = { ...prev };
        keys.forEach((k) => {
          next[k] = "";
        });
        return next;
      });
    }
  };

  const handleSave = async () => {
    const nextErrors = {
      storeName: validateText(settings.storeName, { label: "Store name", required: true, min: 2, max: 100 }),
      supportEmail: validateEmail(settings.supportEmail, { label: "Support email", required: true }),
      phone: validatePhone(settings.phone, { label: "Contact phone", required: false, strictIndian: true }),
      freeDeliveryThreshold: validateNumber(settings.freeDeliveryThreshold, { label: "Free delivery threshold", required: true, min: 0 }),
      deliveryFee: validateNumber(settings.deliveryFee, { label: "Standard delivery fee", required: true, min: 0 }),
      lowStockThreshold: validateNumber(settings.lowStockThreshold, { label: "Low stock threshold", required: true, min: 1, integer: true }),
    };
    setErrors(nextErrors);
    const first = firstError(nextErrors);
    if (first) {
      if (nextErrors.storeName || nextErrors.supportEmail || nextErrors.phone) {
        setActiveTab("store");
      } else if (nextErrors.freeDeliveryThreshold || nextErrors.deliveryFee) {
        setActiveTab("delivery");
      } else if (nextErrors.lowStockThreshold) {
        setActiveTab("alerts");
      }
      toast.error(first);
      return;
    }
    try {
      setSaving(true);
      const res = await updateAdminSettings({
        ...settings,
        storeName: settings.storeName.trim(),
        supportEmail: settings.supportEmail.trim(),
        phone: String(settings.phone || "").trim(),
        freeDeliveryThreshold: Math.max(
          0,
          Number(settings.freeDeliveryThreshold) || 0,
        ),
        deliveryFee: Math.max(0, Number(settings.deliveryFee) || 0),
        lowStockThreshold: Math.max(
          1,
          Number(settings.lowStockThreshold) || 1,
        ),
      });
      const d = res.data || {};
      setMeta({
        updatedAt: d.updatedAt || null,
        updatedBy: d.updatedBy || null,
      });
      setDirty(false);
      setErrors({});
      toast.success("Settings synced across all devices");
    } catch (e) {
      toast.error(getErrorMessage(e, "Failed to save settings"));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    setDirty(true);
    toast("Defaults loaded — click Save Changes to sync globally");
  };

  const handleLogout = () => {
    clearAuthSession();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  return (
    <div className="radx-page">
      <div className="radx-container">
        {/* HERO */}
        <section className="radx-hero">
          <div className="radx-hero-left">
            <span className="radx-eyebrow">
              <Sparkles size={11} /> Global Store Configuration
            </span>
            <h1 className="radx-title">
              Admin <em>Settings</em>
            </h1>
            <p className="radx-sub">
              Manage RAJBHOG store details, delivery rules, payment toggles, and
              real-time notification thresholds synced across all devices.
            </p>
          </div>
          <div className="radx-hero-actions">
            <button
              type="button"
              className="radx-btn-ghost"
              onClick={handleReset}
              disabled={saving || loading}
            >
              <RotateCcw size={14} />
              <span>Defaults</span>
            </button>
            <button
              type="button"
              className="radx-btn-gold"
              onClick={handleSave}
              disabled={saving || loading}
            >
              {saving ? (
                <Loader2 size={15} className="radx-spin" />
              ) : (
                <Save size={15} />
              )}
              <span>
                {saving ? "Syncing…" : dirty ? "Save Changes" : "Synced"}
              </span>
            </button>
          </div>
        </section>

        <div className="radx-note-banner">
          <CloudCheck size={16} style={{ flexShrink: 0 }} />
          <span>
            Connected to backend settings API (<code>/api/admin/settings</code>)
            {meta.updatedAt
              ? ` · Last synced ${new Date(meta.updatedAt).toLocaleString("en-IN")}${
                  meta.updatedBy ? ` by ${meta.updatedBy}` : ""
                }`
              : " · Ready to sync globally across all devices."}
          </span>
        </div>

        {/* LAYOUT */}
        <div className="radx-settings-layout">
          <nav className="radx-settings-nav" aria-label="Settings sections">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  type="button"
                  className={`radx-settings-tab ${
                    activeTab === t.key ? "is-active" : ""
                  }`}
                  onClick={() => setActiveTab(t.key)}
                >
                  <Icon size={16} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          <section className="radx-settings-panel">
            {loading ? (
              <PageLoader message="Loading settings…" />
            ) : (
              <>
                {activeTab === "store" && (
                  <>
                    <div className="radx-panel-title">
                      <h2>Store Profile</h2>
                      <p>Identity, contact information, and storefront hours.</p>
                    </div>

                    <div className="radx-row-2">
                      <div className="radx-field">
                        <label className="radx-label">Store Name *</label>
                        <input
                          type="text"
                          className={`radx-input ${errors.storeName ? "rb-input-invalid" : ""}`}
                          value={settings.storeName}
                          onChange={(e) => update({ storeName: e.target.value })}
                        />
                        {errors.storeName && <span className="rb-field-error">{errors.storeName}</span>}
                      </div>
                      <div className="radx-field">
                        <label className="radx-label">Tagline</label>
                        <input
                          type="text"
                          className="radx-input"
                          value={settings.tagline}
                          onChange={(e) => update({ tagline: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="radx-row-2">
                      <div className="radx-field">
                        <label className="radx-label">Support Email *</label>
                        <input
                          type="email"
                          className={`radx-input ${errors.supportEmail ? "rb-input-invalid" : ""}`}
                          value={settings.supportEmail}
                          onChange={(e) =>
                            update({ supportEmail: e.target.value })
                          }
                        />
                        {errors.supportEmail && <span className="rb-field-error">{errors.supportEmail}</span>}
                      </div>
                      <div className="radx-field">
                        <label className="radx-label">Contact Phone</label>
                        <input
                          type="tel"
                          className={`radx-input ${errors.phone ? "rb-input-invalid" : ""}`}
                          value={settings.phone}
                          onChange={(e) => update({ phone: e.target.value })}
                        />
                        {errors.phone && <span className="rb-field-error">{errors.phone}</span>}
                      </div>
                    </div>

                    <div className="radx-field">
                      <label className="radx-label">Store Address</label>
                      <textarea
                        className="radx-textarea"
                        rows={2}
                        value={settings.address}
                        onChange={(e) => update({ address: e.target.value })}
                      />
                    </div>

                    <div className="radx-field">
                      <label className="radx-label">Operating Hours</label>
                      <input
                        type="text"
                        className="radx-input"
                        value={settings.hours}
                        onChange={(e) => update({ hours: e.target.value })}
                      />
                    </div>
                  </>
                )}

                {activeTab === "delivery" && (
                  <>
                    <div className="radx-panel-title">
                      <h2>Delivery &amp; Payments</h2>
                      <p>
                        Configure local delivery charges and accepted payment
                        modes.
                      </p>
                    </div>

                    <div className="radx-row-2">
                      <div className="radx-field">
                        <label className="radx-label">
                          Free Delivery Above (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          className={`radx-input ${errors.freeDeliveryThreshold ? "rb-input-invalid" : ""}`}
                          value={settings.freeDeliveryThreshold}
                          onChange={(e) =>
                            update({
                              freeDeliveryThreshold: e.target.value,
                            })
                          }
                        />
                        {errors.freeDeliveryThreshold && (
                          <span className="rb-field-error">{errors.freeDeliveryThreshold}</span>
                        )}
                      </div>
                      <div className="radx-field">
                        <label className="radx-label">
                          Standard Delivery Fee (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          className={`radx-input ${errors.deliveryFee ? "rb-input-invalid" : ""}`}
                          value={settings.deliveryFee}
                          onChange={(e) =>
                            update({ deliveryFee: e.target.value })
                          }
                        />
                        {errors.deliveryFee && (
                          <span className="rb-field-error">{errors.deliveryFee}</span>
                        )}
                      </div>
                    </div>

                    <div className="radx-field">
                      <label className="radx-label">
                        Estimated Delivery Window
                      </label>
                      <input
                        type="text"
                        className="radx-input"
                        value={settings.deliveryWindow}
                        onChange={(e) =>
                          update({ deliveryWindow: e.target.value })
                        }
                      />
                    </div>

                    <ToggleRow
                      title="Cash on Delivery (COD)"
                      desc="Allow local shoppers to pay upon delivery"
                      checked={settings.enableCod}
                      onToggle={() =>
                        update({ enableCod: !settings.enableCod })
                      }
                    />
                    <ToggleRow
                      title="Online Payments (UPI / Card)"
                      desc="Accept instant prepaid orders through gateway"
                      checked={settings.enableOnline}
                      onToggle={() =>
                        update({ enableOnline: !settings.enableOnline })
                      }
                    />
                    <ToggleRow
                      title="Maintenance Mode Banner"
                      desc="Show a temporary store pause notice to visitors"
                      checked={settings.maintenanceMode}
                      onToggle={() =>
                        update({ maintenanceMode: !settings.maintenanceMode })
                      }
                    />
                    <ToggleRow
                      title="Service Hours Banner & Order Cutoff"
                      desc="Show daily service hours banner and pause new orders outside service hours"
                      checked={settings.enforceServiceHours}
                      onToggle={() =>
                        update({
                          enforceServiceHours: !settings.enforceServiceHours,
                        })
                      }
                    />
                    {settings.enforceServiceHours && (
                      <div
                        style={{
                          marginTop: 14,
                          padding: "14px 16px",
                          borderRadius: 14,
                          background: "rgba(252, 248, 242, 0.7)",
                          border: "1px solid rgba(139, 30, 63, 0.1)",
                        }}
                      >
                        <div className="radx-row-2">
                          <div className="radx-field">
                            <label className="radx-label">
                              Service Start Time (IST)
                            </label>
                            <input
                              type="time"
                              className="radx-input"
                              value={settings.serviceStartTime || "07:00"}
                              onChange={(e) =>
                                update({ serviceStartTime: e.target.value })
                              }
                            />
                          </div>
                          <div className="radx-field">
                            <label className="radx-label">
                              Service End Time (IST)
                            </label>
                            <input
                              type="time"
                              className="radx-input"
                              value={settings.serviceEndTime || "21:30"}
                              onChange={(e) =>
                                update({ serviceEndTime: e.target.value })
                              }
                            />
                          </div>
                        </div>

                        <div
                          style={{
                            marginTop: 12,
                            padding: "8px 12px",
                            borderRadius: 10,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            fontSize: "0.8rem",
                            fontWeight: 700,
                            background: isServiceOpenClient(settings)
                              ? "rgba(21, 128, 61, 0.1)"
                              : "rgba(185, 28, 28, 0.1)",
                            color: isServiceOpenClient(settings)
                              ? "#15803d"
                              : "#b91c1c",
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "999px",
                              background: isServiceOpenClient(settings)
                                ? "#15803d"
                                : "#b91c1c",
                              flexShrink: 0,
                            }}
                          />
                          <span>
                            {isServiceOpenClient(settings)
                              ? `Currently Open (${formatServiceHoursRange(settings)}) — Orders are being accepted.`
                              : `Currently Closed (${formatServiceHoursRange(settings)}) — New orders are paused until opening time.`}
                          </span>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {activeTab === "alerts" && (
                  <>
                    <div className="radx-panel-title">
                      <h2>Alerts &amp; Inventory</h2>
                      <p>
                        Control which real-time notifications are pushed to
                        admins.
                      </p>
                    </div>

                    <div className="radx-field" style={{ maxWidth: 260 }}>
                      <label className="radx-label">
                        Low Stock Threshold (qty)
                      </label>
                      <input
                        type="number"
                        min="1"
                        className="radx-input"
                        value={settings.lowStockThreshold}
                        onChange={(e) =>
                          update({
                            lowStockThreshold: Math.max(
                              1,
                              Number(e.target.value) || 1,
                            ),
                          })
                        }
                      />
                    </div>

                    <ToggleRow
                      title="New Order Alerts"
                      desc="Push live notification when a customer places an order"
                      checked={settings.notifyOrders}
                      onToggle={() =>
                        update({ notifyOrders: !settings.notifyOrders })
                      }
                    />
                    <ToggleRow
                      title="Return Request Alerts"
                      desc="Push live notification for pending return requests"
                      checked={settings.notifyReturns}
                      onToggle={() =>
                        update({ notifyReturns: !settings.notifyReturns })
                      }
                    />
                    <ToggleRow
                      title="Customer Inquiry Alerts"
                      desc="Push live notification for new contact form messages"
                      checked={settings.notifyContacts}
                      onToggle={() =>
                        update({ notifyContacts: !settings.notifyContacts })
                      }
                    />
                  </>
                )}

                {activeTab === "security" && (
                  <>
                    <div className="radx-panel-title">
                      <h2>Admin Session</h2>
                      <p>Review your active administrator session and controls.</p>
                    </div>

                    <div className="radx-setting-row">
                      <div>
                        <strong>Active Role</strong>
                        <small>Signed into the RAJBHOG Admin Console</small>
                      </div>
                      <span className="radx-badge tone-maroon">{role}</span>
                    </div>

                    <div className="radx-setting-row">
                      <div>
                        <strong>Load Default Values</strong>
                        <small>
                          Load factory defaults into the form (Save to apply)
                        </small>
                      </div>
                      <button
                        type="button"
                        className="radx-btn-outline"
                        onClick={handleReset}
                      >
                        <RotateCcw size={14} /> Reset
                      </button>
                    </div>

                    <div className="radx-setting-row">
                      <div>
                        <strong>Sign Out</strong>
                        <small>
                          End this session and return to the login screen
                        </small>
                      </div>
                      <button
                        type="button"
                        className="radx-action-btn is-reject"
                        style={{ height: 38, padding: "0 16px" }}
                        onClick={handleLogout}
                      >
                        <LogOut size={14} /> Sign Out
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ title, desc, checked, onToggle }) {
  return (
    <div className="radx-setting-row">
      <div>
        <strong>{title}</strong>
        <small>{desc}</small>
      </div>
      <button
        type="button"
        className={`radx-switch ${checked ? "on" : "off"}`}
        onClick={onToggle}
        aria-pressed={checked}
      >
        <span className="radx-switch-thumb" />
      </button>
    </div>
  );
}
