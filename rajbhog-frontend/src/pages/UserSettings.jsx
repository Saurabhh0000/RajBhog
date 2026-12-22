import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Check,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  Sparkles,
  Star,
  Trash2,
  User,
  X,
} from "lucide-react";
import { getMyProfile, updateFullName } from "../api/user/profileApi";
import {
  getPhones,
  addPhone,
  makePrimaryPhone,
  deletePhone,
} from "../api/user/phoneApi";
import {
  getMyAddresses,
  addAddress,
  makeDefaultAddress,
  deleteAddress,
} from "../api/user/addressApi";
import "../styles/UserPortal.css";

const EMPTY_ADDR = {
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
};

export default function UserSettings() {
  const [activeTab, setActiveTab] = useState("profile");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [phones, setPhones] = useState([]);
  const [addresses, setAddresses] = useState([]);

  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [phoneInput, setPhoneInput] = useState("");
  const [addressInput, setAddressInput] = useState(EMPTY_ADDR);

  const loadAll = async () => {
    try {
      const [p, ph, ad] = await Promise.all([
        getMyProfile(),
        getPhones(),
        getMyAddresses(),
      ]);
      setProfile(p.data);
      setFullName(p.data?.fullName || "");
      setPhones(Array.isArray(ph.data) ? ph.data : []);
      setAddresses(Array.isArray(ad.data) ? ad.data : []);
    } catch {
      toast.error("Could not load your account details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([getMyProfile(), getPhones(), getMyAddresses()])
      .then(([p, ph, ad]) => {
        if (!active) return;
        setProfile(p.data);
        setFullName(p.data?.fullName || "");
        setPhones(Array.isArray(ph.data) ? ph.data : []);
        setAddresses(Array.isArray(ad.data) ? ad.data : []);
      })
      .catch(() => {
        if (active) toast.error("Could not load your account details");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveName = async () => {
    if (!fullName.trim()) {
      toast.error("Full name cannot be empty");
      return;
    }
    try {
      await updateFullName(fullName.trim());
      localStorage.setItem("fullName", fullName.trim());
      toast.success("Name updated successfully");
      await loadAll();
    } catch {
      toast.error("Failed to update name");
    }
  };

  const savePhone = async () => {
    if (!/^[0-9]{10}$/.test(phoneInput.trim())) {
      toast.error("Enter a valid 10-digit mobile number");
      return;
    }
    try {
      await addPhone({ phoneNumber: phoneInput.trim() });
      toast.success("Phone number added");
      setPhoneInput("");
      setShowPhoneModal(false);
      await loadAll();
    } catch {
      toast.error("Failed to add phone number");
    }
  };

  const saveAddress = async () => {
    const { addressLine1, city, state, pincode } = addressInput;
    if (!addressLine1.trim() || !city.trim() || !state.trim() || !/^[0-9]{6}$/.test(pincode.trim())) {
      toast.error("Fill all required fields with a valid 6-digit pincode");
      return;
    }
    try {
      await addAddress(addressInput);
      toast.success("Delivery address added");
      setShowAddressModal(false);
      setAddressInput(EMPTY_ADDR);
      await loadAll();
    } catch {
      toast.error("Failed to add address");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === "phone") {
        await deletePhone(deleteTarget.id);
        toast.success("Phone removed");
      } else {
        await deleteAddress(deleteTarget.id);
        toast.success("Address removed");
      }
      setDeleteTarget(null);
      await loadAll();
    } catch {
      toast.error("Could not delete item");
    }
  };

  if (loading) {
    return (
      <div className="rup-page">
        <div className="rup-loading">
          <Loader2 size={28} className="rup-spin" />
          <span>Loading your account…</span>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const completion =
    (profile.fullName ? 34 : 0) +
    (phones.length > 0 ? 33 : 0) +
    (addresses.length > 0 ? 33 : 0);

  return (
    <div className="rup-page">
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Sparkles size={11} /> Account Preferences
          </span>
          <h1 className="rup-title">
            {profile.fullName || <em>Your Account</em>}
          </h1>
          <p className="rup-sub" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Mail size={13} /> {profile.email}
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#fde68a", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Profile {completion}% complete
          </div>
          <div className="rup-progress">
            <i style={{ width: `${completion}%` }} />
          </div>
        </div>
      </section>

      <div className="rup-tabs">
        <button
          type="button"
          className={`rup-tab ${activeTab === "profile" ? "is-active" : ""}`}
          onClick={() => setActiveTab("profile")}
        >
          <User size={15} /> Profile
        </button>
        <button
          type="button"
          className={`rup-tab ${activeTab === "phones" ? "is-active" : ""}`}
          onClick={() => setActiveTab("phones")}
        >
          <Phone size={15} /> Phones ({phones.length})
        </button>
        <button
          type="button"
          className={`rup-tab ${activeTab === "addresses" ? "is-active" : ""}`}
          onClick={() => setActiveTab("addresses")}
        >
          <MapPin size={15} /> Addresses ({addresses.length})
        </button>
      </div>

      {/* PROFILE */}
      {activeTab === "profile" && (
        <section className="rup-panel" style={{ maxWidth: 680 }}>
          <div className="rup-section-title">
            <span className="rup-section-ico">
              <User size={18} />
            </span>
            <h2>Personal Information</h2>
          </div>

          <div className="rup-field">
            <label className="rup-label">Full Name</label>
            <input
              type="text"
              className="rup-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
            />
          </div>

          <div className="rup-field">
            <label className="rup-label">Email Address</label>
            <input
              type="email"
              className="rup-input"
              value={profile.email}
              disabled
            />
          </div>

          <button
            type="button"
            className="rup-btn-primary"
            style={{ alignSelf: "flex-start" }}
            onClick={saveName}
          >
            <Save size={15} /> Save Changes
          </button>
        </section>
      )}

      {/* PHONES */}
      {activeTab === "phones" && (
        <section className="rup-panel">
          <div className="rup-section-head">
            <div className="rup-section-title">
              <span className="rup-section-ico">
                <Phone size={18} />
              </span>
              <h2>Phone Numbers</h2>
            </div>
            <button
              type="button"
              className="rup-btn-primary"
              onClick={() => setShowPhoneModal(true)}
            >
              <Plus size={15} /> Add Phone
            </button>
          </div>

          {phones.length === 0 ? (
            <div className="rup-empty" style={{ border: "none", padding: "32px 12px" }}>
              <p>No phone numbers saved yet.</p>
            </div>
          ) : (
            <div className="rup-list">
              {phones.map((p) => (
                <div key={p.id} className="rup-row">
                  <span className="rup-stat-ico tone-maroon">
                    <Phone size={17} />
                  </span>
                  <div className="rup-row-main">
                    <div className="rup-row-title">{p.phoneNumber}</div>
                    {p.isPrimary && (
                      <span className="rup-badge tone-gold" style={{ marginTop: 4 }}>
                        <Star size={10} /> Primary
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {!p.isPrimary && (
                      <button
                        type="button"
                        className="rup-btn-outline"
                        style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                        onClick={() => makePrimaryPhone(p.id).then(loadAll)}
                      >
                        Make Primary
                      </button>
                    )}
                    <button
                      type="button"
                      className="rup-btn-danger"
                      style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                      onClick={() => setDeleteTarget({ type: "phone", id: p.id })}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ADDRESSES */}
      {activeTab === "addresses" && (
        <section className="rup-panel">
          <div className="rup-section-head">
            <div className="rup-section-title">
              <span className="rup-section-ico">
                <MapPin size={18} />
              </span>
              <h2>Delivery Addresses</h2>
            </div>
            <button
              type="button"
              className="rup-btn-primary"
              onClick={() => setShowAddressModal(true)}
            >
              <Plus size={15} /> Add Address
            </button>
          </div>

          {addresses.length === 0 ? (
            <div className="rup-empty" style={{ border: "none", padding: "32px 12px" }}>
              <p>No delivery addresses saved yet.</p>
            </div>
          ) : (
            <div className="rup-list">
              {addresses.map((a) => (
                <div key={a.id} className="rup-row">
                  <span className="rup-stat-ico tone-gold">
                    <MapPin size={17} />
                  </span>
                  <div className="rup-row-main">
                    <div className="rup-row-title">{a.addressLine1}</div>
                    <div className="rup-row-sub">
                      {a.addressLine2 ? `${a.addressLine2}, ` : ""}
                      {a.city}, {a.state} — {a.pincode}
                    </div>
                    {a.isDefault && (
                      <span className="rup-badge tone-green" style={{ marginTop: 5 }}>
                        <Check size={10} /> Default
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {!a.isDefault && (
                      <button
                        type="button"
                        className="rup-btn-outline"
                        style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                        onClick={() => makeDefaultAddress(a.id).then(loadAll)}
                      >
                        Make Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="rup-btn-danger"
                      style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                      onClick={() => setDeleteTarget({ type: "address", id: a.id })}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PHONE MODAL */}
      {showPhoneModal && (
        <div className="rup-backdrop" onClick={() => setShowPhoneModal(false)}>
          <div className="rup-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rup-modal-head">
              <h3>Add Phone Number</h3>
              <button
                type="button"
                className="rup-btn-outline"
                style={{ minHeight: 32, padding: "0 8px" }}
                onClick={() => setShowPhoneModal(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="rup-modal-body">
              <div className="rup-field">
                <label className="rup-label">10-Digit Mobile Number</label>
                <input
                  type="tel"
                  maxLength={10}
                  className="rup-input"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="9876543210"
                />
              </div>
            </div>
            <div className="rup-modal-foot">
              <button
                type="button"
                className="rup-btn-outline"
                onClick={() => setShowPhoneModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rup-btn-primary"
                onClick={savePhone}
              >
                Save Phone
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADDRESS MODAL */}
      {showAddressModal && (
        <div className="rup-backdrop" onClick={() => setShowAddressModal(false)}>
          <div className="rup-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rup-modal-head">
              <h3>Add Delivery Address</h3>
              <button
                type="button"
                className="rup-btn-outline"
                style={{ minHeight: 32, padding: "0 8px" }}
                onClick={() => setShowAddressModal(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="rup-modal-body">
              <div className="rup-field">
                <label className="rup-label">Address Line 1 *</label>
                <input
                  className="rup-input"
                  value={addressInput.addressLine1}
                  onChange={(e) =>
                    setAddressInput({ ...addressInput, addressLine1: e.target.value })
                  }
                  placeholder="House no., Building"
                />
              </div>
              <div className="rup-field">
                <label className="rup-label">Address Line 2</label>
                <input
                  className="rup-input"
                  value={addressInput.addressLine2}
                  onChange={(e) =>
                    setAddressInput({ ...addressInput, addressLine2: e.target.value })
                  }
                  placeholder="Street, Landmark (optional)"
                />
              </div>
              <div className="rup-row-2">
                <div className="rup-field">
                  <label className="rup-label">City *</label>
                  <input
                    className="rup-input"
                    value={addressInput.city}
                    onChange={(e) =>
                      setAddressInput({ ...addressInput, city: e.target.value })
                    }
                  />
                </div>
                <div className="rup-field">
                  <label className="rup-label">State *</label>
                  <input
                    className="rup-input"
                    value={addressInput.state}
                    onChange={(e) =>
                      setAddressInput({ ...addressInput, state: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="rup-field">
                <label className="rup-label">Pincode *</label>
                <input
                  className="rup-input"
                  maxLength={6}
                  value={addressInput.pincode}
                  onChange={(e) =>
                    setAddressInput({ ...addressInput, pincode: e.target.value })
                  }
                  placeholder="802215"
                />
              </div>
            </div>
            <div className="rup-modal-foot">
              <button
                type="button"
                className="rup-btn-outline"
                onClick={() => setShowAddressModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rup-btn-primary"
                onClick={saveAddress}
              >
                Save Address
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="rup-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="rup-modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="rup-modal-head">
              <h3>Confirm Deletion</h3>
              <button
                type="button"
                className="rup-btn-outline"
                style={{ minHeight: 32, padding: "0 8px" }}
                onClick={() => setDeleteTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="rup-modal-body">
              <p style={{ display: "flex", alignItems: "center", gap: 8, color: "#4a3a3f", fontSize: "0.88rem" }}>
                <AlertTriangle size={18} color="#be123c" />
                Delete this saved {deleteTarget.type}? This cannot be undone.
              </p>
            </div>
            <div className="rup-modal-foot">
              <button
                type="button"
                className="rup-btn-outline"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rup-btn-danger"
                onClick={confirmDelete}
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
