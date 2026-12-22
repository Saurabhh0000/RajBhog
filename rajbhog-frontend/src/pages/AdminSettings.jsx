import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Bell,
  Info,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import "../styles/AdminConsole.css";

const STORAGE_KEY = "rajbhog_admin_settings";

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

  notifyOrders: true,
  notifyReturns: true,
  notifyContacts: true,
  lowStockThreshold: 5,
};

function loadInitialSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const TABS = [
  { key: "store", label: "Store Profile", icon: Store },
  { key: "delivery", label: "Delivery & Payments", icon: Truck },
  { key: "alerts", label: "Alerts & Inventory", icon: Bell },
  { key: "security", label: "Admin Session", icon: ShieldCheck },
];

export default function AdminSettings() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("store");
  const [settings, setSettings] = useState(loadInitialSettings);
  const [dirty, setDirty] = useState(false);
  const role = localStorage.getItem("role") || "ADMIN";

  const update = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setDirty(false);
      toast.success("Settings saved locally");
    } catch {
      toast.error("Could not save settings");
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
    setDirty(false);
    toast.success("Default settings restored");
  };

  const handleLogout = () => {
    localStorage.clear();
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
              <Sparkles size={11} /> Store Configuration
            </span>
            <h1 className="radx-title">
              Admin <em>Settings</em>
            </h1>
            <p className="radx-sub">
              Manage RAJBHOG store details, local delivery rules, payment
              toggles, alert thresholds, and your admin session.
            </p>
          </div>
          <div className="radx-hero-actions">
            <button
              type="button"
              className="radx-btn-ghost"
              onClick={handleReset}
            >
              <RotateCcw size={14} />
              <span>Restore Defaults</span>
            </button>
            <button
              type="button"
              className="radx-btn-gold"
              onClick={handleSave}
            >
              <Save size={15} />
              <span>{dirty ? "Save Changes" : "Saved"}</span>
            </button>
          </div>
        </section>

        <div className="radx-note-banner">
          <Info size={16} style={{ flexShrink: 0 }} />
          <span>
            Store preferences are currently saved in this browser. Connect a
            backend settings endpoint whenever you want changes synced globally
            for all devices.
          </span>
        </div>

        {/* LAYOUT */}
        <div className="radx-settings-layout">
          {/* Nav */}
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

          {/* Content Panel */}
          <section className="radx-settings-panel">
            {activeTab === "store" && (
              <>
                <div className="radx-panel-title">
                  <h2>Store Profile</h2>
                  <p>Identity, contact information, and storefront hours.</p>
                </div>

                <div className="radx-row-2">
                  <div className="radx-field">
                    <label className="radx-label">Store Name</label>
                    <input
                      type="text"
                      className="radx-input"
                      value={settings.storeName}
                      onChange={(e) => update({ storeName: e.target.value })}
                    />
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
                    <label className="radx-label">Support Email</label>
                    <input
                      type="email"
                      className="radx-input"
                      value={settings.supportEmail}
                      onChange={(e) => update({ supportEmail: e.target.value })}
                    />
                  </div>
                  <div className="radx-field">
                    <label className="radx-label">Contact Phone</label>
                    <input
                      type="tel"
                      className="radx-input"
                      value={settings.phone}
                      onChange={(e) => update({ phone: e.target.value })}
                    />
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
                  <p>Configure local delivery charges and accepted payment modes.</p>
                </div>

                <div className="radx-row-2">
                  <div className="radx-field">
                    <label className="radx-label">
                      Free Delivery Above (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="radx-input"
                      value={settings.freeDeliveryThreshold}
                      onChange={(e) =>
                        update({
                          freeDeliveryThreshold: Number(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                  <div className="radx-field">
                    <label className="radx-label">Standard Delivery Fee (₹)</label>
                    <input
                      type="number"
                      min="0"
                      className="radx-input"
                      value={settings.deliveryFee}
                      onChange={(e) =>
                        update({ deliveryFee: Number(e.target.value) || 0 })
                      }
                    />
                  </div>
                </div>

                <div className="radx-field">
                  <label className="radx-label">Estimated Delivery Window</label>
                  <input
                    type="text"
                    className="radx-input"
                    value={settings.deliveryWindow}
                    onChange={(e) => update({ deliveryWindow: e.target.value })}
                  />
                </div>

                <ToggleRow
                  title="Cash on Delivery (COD)"
                  desc="Allow local shoppers to pay upon delivery"
                  checked={settings.enableCod}
                  onToggle={() => update({ enableCod: !settings.enableCod })}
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
              </>
            )}

            {activeTab === "alerts" && (
              <>
                <div className="radx-panel-title">
                  <h2>Alerts &amp; Inventory</h2>
                  <p>Stay informed about orders, returns, and low-stock packs.</p>
                </div>

                <div className="radx-field" style={{ maxWidth: 260 }}>
                  <label className="radx-label">Low Stock Threshold (qty)</label>
                  <input
                    type="number"
                    min="1"
                    className="radx-input"
                    value={settings.lowStockThreshold}
                    onChange={(e) =>
                      update({
                        lowStockThreshold: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                  />
                </div>

                <ToggleRow
                  title="New Order Alerts"
                  desc="Highlight new incoming orders in the admin console"
                  checked={settings.notifyOrders}
                  onToggle={() =>
                    update({ notifyOrders: !settings.notifyOrders })
                  }
                />
                <ToggleRow
                  title="Return Request Alerts"
                  desc="Flag pending customer return requests for quick review"
                  checked={settings.notifyReturns}
                  onToggle={() =>
                    update({ notifyReturns: !settings.notifyReturns })
                  }
                />
                <ToggleRow
                  title="Customer Inquiry Alerts"
                  desc="Surface unread contact form submissions"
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
                    <strong>Clear Saved Preferences</strong>
                    <small>Reset local admin dashboard preferences to default</small>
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
                    <small>End this session and return to the login screen</small>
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
