// src/pages/UserSettings.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Check,
  Headphones,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";

import { getMyProfile, updateFullName } from "../api/user/profileApi";
import {
  addPhone,
  deletePhone,
  getPhones,
  makePrimaryPhone,
} from "../api/user/phoneApi";
import {
  addAddress,
  deleteAddress,
  getMyAddresses,
  makeDefaultAddress,
} from "../api/user/addressApi";
import PageLoader from "../components/PageLoader";
import { getErrorMessage } from "../utils/getErrorMessage";
import {
  firstError,
  validateName,
  validatePhone,
  validatePincode,
  validateText,
} from "../utils/validators";
import "../styles/UserPortal.css";

const EMPTY_ADDR = {
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
};

function getInitials(name, email) {
  const source = (name || email || "R").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function UserSettings() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("profile");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingName, setSavingName] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [fullName, setFullName] = useState("");
  const [phones, setPhones] = useState([]);
  const [addresses, setAddresses] = useState([]);

  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [phoneInput, setPhoneInput] = useState("");
  const [addressInput, setAddressInput] = useState(EMPTY_ADDR);
  const [nameError, setNameError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [addrErrors, setAddrErrors] = useState({});

  const anyModalOpen = showPhoneModal || showAddressModal || Boolean(deleteTarget);

  useEffect(() => {
    if (!anyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") {
        setShowPhoneModal(false);
        setShowAddressModal(false);
        setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [anyModalOpen]);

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
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load your account details"));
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
      .catch((err) => {
        if (active) {
          toast.error(
            getErrorMessage(err, "Could not load your account details"),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const primaryPhone = useMemo(
    () => phones.find((p) => p.isPrimary) || phones[0] || null,
    [phones],
  );
  const defaultAddress = useMemo(
    () => addresses.find((a) => a.isDefault) || addresses[0] || null,
    [addresses],
  );

  const saveName = async () => {
    const err = validateName(fullName, { label: "Full name", required: true, min: 3, max: 80 });
    if (err) {
      setNameError(err);
      toast.error(err);
      return;
    }
    setNameError("");
    const trimmed = fullName.trim();
    try {
      setSavingName(true);
      await updateFullName(trimmed);
      localStorage.setItem("fullName", trimmed);
      toast.success("Profile name updated");
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update name"));
    } finally {
      setSavingName(false);
    }
  };

  const savePhone = async () => {
    const clean = phoneInput.replace(/\D/g, "");
    const err = validatePhone(clean, { label: "Mobile number", required: true, strictIndian: true });
    if (err) {
      setPhoneError(err);
      toast.error(err);
      return;
    }
    setPhoneError("");
    try {
      setSavingPhone(true);
      await addPhone({ phoneNumber: clean });
      toast.success("Phone number added");
      setPhoneInput("");
      setShowPhoneModal(false);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to add phone number"));
    } finally {
      setSavingPhone(false);
    }
  };

  const saveAddress = async () => {
    const { addressLine1, city, state, pincode } = addressInput;
    const nextErrors = {
      addressLine1: validateText(addressLine1, { label: "Address Line 1", required: true, min: 5, max: 200 }),
      city: validateText(city, { label: "City", required: true, min: 2, max: 80 }),
      state: validateText(state, { label: "State", required: true, min: 2, max: 80 }),
      pincode: validatePincode(pincode, { required: true }),
    };
    setAddrErrors(nextErrors);
    const first = firstError(nextErrors);
    if (first) {
      toast.error(first);
      return;
    }
    try {
      setSavingAddr(true);
      await addAddress({
        ...addressInput,
        addressLine1: addressLine1.trim(),
        addressLine2: addressInput.addressLine2.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
      });
      toast.success("Delivery address added");
      setShowAddressModal(false);
      setAddressInput(EMPTY_ADDR);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to add address"));
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetPrimaryPhone = async (id) => {
    try {
      setBusyId(`ph-${id}`);
      await makePrimaryPhone(id);
      toast.success("Primary phone updated");
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update primary phone"));
    } finally {
      setBusyId(null);
    }
  };

  const handleSetDefaultAddress = async (id) => {
    try {
      setBusyId(`ad-${id}`);
      await makeDefaultAddress(id);
      toast.success("Default delivery address updated");
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update default address"));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setBusyId(`del-${deleteTarget.id}`);
      if (deleteTarget.type === "phone") {
        await deletePhone(deleteTarget.id);
        toast.success("Phone number removed");
      } else {
        await deleteAddress(deleteTarget.id);
        toast.success("Address removed");
      }
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete item"));
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("fullName");
    toast.success("Signed out successfully");
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="rup-page">
        <PageLoader message="Loading your profile…" />
      </div>
    );
  }

  if (!profile) return null;

  const hasName = Boolean(profile.fullName?.trim());
  const hasPhone = phones.length > 0;
  const hasAddr = addresses.length > 0;
  const completion = (hasName ? 34 : 0) + (hasPhone ? 33 : 0) + (hasAddr ? 33 : 0);
  const nameChanged = fullName.trim() !== (profile.fullName || "").trim();

  return (
    <div className="rup-page">
      {/* MODERN IDENTITY HERO */}
      <section className="rup-prof-hero">
        <div className="rup-prof-identity">
          <div className="rup-avatar" aria-hidden="true">
            {getInitials(profile.fullName, profile.email)}
            <span className="rup-avatar-dot" title="Verified account">
              <Check size={12} strokeWidth={3} />
            </span>
          </div>

          <div className="rup-prof-meta">
            <span className="rup-eyebrow">
              <BadgeCheck size={12} /> Verified RAJBHOG Member
            </span>
            <h1 className="rup-title">
              {profile.fullName || <em>Your Profile</em>}
            </h1>
            <div className="rup-prof-chips">
              <span className="rup-prof-chip">
                <Mail size={12} /> {profile.email}
              </span>
              {primaryPhone && (
                <span className="rup-prof-chip">
                  <Phone size={12} /> +91 {primaryPhone.phoneNumber}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="rup-prof-progress-card">
          <div className="rup-prof-prog-top">
            <span>Profile Strength</span>
            <span>{completion}%</span>
          </div>
          <div className="rup-progress" style={{ width: "100%" }}>
            <i style={{ width: `${completion}%` }} />
          </div>
          <div className="rup-prof-checklist">
            <span className={`rup-prof-check ${hasName ? "is-done" : ""}`}>
              <Check size={10} /> Name
            </span>
            <span className={`rup-prof-check ${hasPhone ? "is-done" : ""}`}>
              <Check size={10} /> Phone
            </span>
            <span className={`rup-prof-check ${hasAddr ? "is-done" : ""}`}>
              <Check size={10} /> Address
            </span>
          </div>
        </div>
      </section>

      {/* SNAPSHOT STATS */}
      <section className="rup-stats">
        <div className="rup-stat">
          <span className="rup-stat-ico tone-maroon">
            <Phone size={20} />
          </span>
          <div className="rup-stat-body">
            <span className="rup-stat-label">Saved Phones</span>
            <strong className="rup-stat-value">{phones.length}</strong>
          </div>
        </div>
        <div className="rup-stat">
          <span className="rup-stat-ico tone-gold">
            <MapPin size={20} />
          </span>
          <div className="rup-stat-body">
            <span className="rup-stat-label">Delivery Addresses</span>
            <strong className="rup-stat-value">{addresses.length}</strong>
          </div>
        </div>
        <div className="rup-stat">
          <span className="rup-stat-ico tone-green">
            <ShieldCheck size={20} />
          </span>
          <div className="rup-stat-body">
            <span className="rup-stat-label">Default Pincode</span>
            <strong className="rup-stat-value">
              {defaultAddress?.pincode || "—"}
            </strong>
          </div>
        </div>
      </section>

      {/* TABS */}
      <div className="rup-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "profile"}
          className={`rup-tab ${activeTab === "profile" ? "is-active" : ""}`}
          onClick={() => setActiveTab("profile")}
        >
          <User size={15} /> Profile Overview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "phones"}
          className={`rup-tab ${activeTab === "phones" ? "is-active" : ""}`}
          onClick={() => setActiveTab("phones")}
        >
          <Phone size={15} /> Phones ({phones.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "addresses"}
          className={`rup-tab ${activeTab === "addresses" ? "is-active" : ""}`}
          onClick={() => setActiveTab("addresses")}
        >
          <MapPin size={15} /> Addresses ({addresses.length})
        </button>
      </div>

      {/* PROFILE TAB */}
      {activeTab === "profile" && (
        <div className="rup-prof-grid">
          <section className="rup-panel">
            <div className="rup-section-title">
              <span className="rup-section-ico">
                <User size={18} />
              </span>
              <h2>Personal Information</h2>
            </div>

            <div className="rup-field">
              <label className="rup-label" htmlFor="prof-fullname">
                Full Name
              </label>
              <div className="rup-input-wrap">
                <User size={16} className="rup-input-ico" />
                <input
                  id="prof-fullname"
                  type="text"
                  className={`rup-input has-ico ${nameError ? "rb-input-invalid" : ""}`}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (nameError) setNameError("");
                  }}
                  placeholder="Enter your full name"
                />
              </div>
              {nameError && <span className="rb-field-error">{nameError}</span>}
            </div>

            <div className="rup-field">
              <label className="rup-label" htmlFor="prof-email">
                Verified Email Address
              </label>
              <div className="rup-input-wrap">
                <Mail size={16} className="rup-input-ico" />
                <input
                  id="prof-email"
                  type="email"
                  className="rup-input has-ico"
                  value={profile.email}
                  disabled
                />
              </div>
              <span style={{ fontSize: "0.75rem", color: "#15803d", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <BadgeCheck size={13} /> Used for OTP login &amp; order invoices
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <button
                type="button"
                className="rup-btn-primary"
                disabled={savingName || !nameChanged}
                onClick={saveName}
              >
                <Save size={15} />
                {savingName ? "Saving…" : "Save Changes"}
              </button>
              {nameChanged && (
                <button
                  type="button"
                  className="rup-btn-outline"
                  onClick={() => setFullName(profile.fullName || "")}
                >
                  Reset
                </button>
              )}
            </div>
          </section>

          <div className="rup-col">
            <section className="rup-panel">
              <div className="rup-section-title">
                <span className="rup-section-ico">
                  <ShieldCheck size={18} />
                </span>
                <h2>Quick Access</h2>
              </div>

              <div className="rup-list">
                <button
                  type="button"
                  className="rup-shortcut-btn"
                  onClick={() => navigate("/user/orders")}
                >
                  <span className="rup-shortcut-left">
                    <span className="rup-shortcut-ico">
                      <Package size={16} />
                    </span>
                    My Orders &amp; Invoices
                  </span>
                  <ArrowRight size={15} color="#766267" />
                </button>

                <button
                  type="button"
                  className="rup-shortcut-btn"
                  onClick={() => navigate("/user/wallet")}
                >
                  <span className="rup-shortcut-left">
                    <span className="rup-shortcut-ico">
                      <Wallet size={16} />
                    </span>
                    RAJBHOG Wallet &amp; Refunds
                  </span>
                  <ArrowRight size={15} color="#766267" />
                </button>

                <button
                  type="button"
                  className="rup-shortcut-btn"
                  onClick={() => navigate("/user/my-contacts")}
                >
                  <span className="rup-shortcut-left">
                    <span className="rup-shortcut-ico">
                      <Headphones size={16} />
                    </span>
                    Support Tickets
                  </span>
                  <ArrowRight size={15} color="#766267" />
                </button>
              </div>

              <div className="rup-hr" />

              <div className="rup-alert-note is-success">
                <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  Secured with <strong>passwordless OTP login</strong>. No
                  password to remember or leak.
                </span>
              </div>

              <button
                type="button"
                className="rup-btn-danger"
                style={{ width: "100%" }}
                onClick={handleLogout}
              >
                <LogOut size={15} /> Sign Out of Account
              </button>
            </section>
          </div>
        </div>
      )}

      {/* PHONES TAB */}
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
            <div className="rup-empty" style={{ border: "none", padding: "36px 12px" }}>
              <span className="rup-empty-ico">
                <Phone size={24} />
              </span>
              <h3>No phone numbers saved</h3>
              <p>Add a mobile number so our delivery partner can reach you easily.</p>
              <button
                type="button"
                className="rup-btn-primary"
                onClick={() => setShowPhoneModal(true)}
              >
                <Plus size={15} /> Add Your First Phone
              </button>
            </div>
          ) : (
            <div className="rup-entity-grid">
              {phones.map((p) => (
                <article
                  key={p.id}
                  className={`rup-entity-card ${p.isPrimary ? "is-primary" : ""}`}
                >
                  <div className="rup-entity-top">
                    <span className={`rup-stat-ico ${p.isPrimary ? "tone-gold" : "tone-maroon"}`}>
                      <Phone size={18} />
                    </span>
                    <div className="rup-entity-main">
                      <p className="rup-entity-title">+91 {p.phoneNumber}</p>
                      <p className="rup-entity-sub">
                        {p.isPrimary
                          ? "Used for order updates & doorstep delivery"
                          : "Alternate contact number"}
                      </p>
                    </div>
                    {p.isPrimary && (
                      <span className="rup-badge tone-gold">
                        <Star size={10} /> Primary
                      </span>
                    )}
                  </div>

                  <div className="rup-entity-foot">
                    {!p.isPrimary && (
                      <button
                        type="button"
                        className="rup-btn-outline"
                        disabled={busyId === `ph-${p.id}`}
                        style={{ minHeight: 34, padding: "0 13px", fontSize: 12 }}
                        onClick={() => handleSetPrimaryPhone(p.id)}
                      >
                        {busyId === `ph-${p.id}` ? "Updating…" : "Make Primary"}
                      </button>
                    )}
                    <button
                      type="button"
                      className="rup-btn-danger"
                      style={{ minHeight: 34, padding: "0 13px", fontSize: 12 }}
                      onClick={() => setDeleteTarget({ type: "phone", id: p.id })}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ADDRESSES TAB */}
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
            <div className="rup-empty" style={{ border: "none", padding: "36px 12px" }}>
              <span className="rup-empty-ico">
                <MapPin size={24} />
              </span>
              <h3>No delivery addresses saved</h3>
              <p>Save your home or shop address for faster one-tap checkout.</p>
              <button
                type="button"
                className="rup-btn-primary"
                onClick={() => setShowAddressModal(true)}
              >
                <Plus size={15} /> Add Delivery Address
              </button>
            </div>
          ) : (
            <div className="rup-entity-grid">
              {addresses.map((a) => (
                <article
                  key={a.id}
                  className={`rup-entity-card ${a.isDefault ? "is-primary" : ""}`}
                >
                  <div className="rup-entity-top">
                    <span className={`rup-stat-ico ${a.isDefault ? "tone-green" : "tone-maroon"}`}>
                      <MapPin size={18} />
                    </span>
                    <div className="rup-entity-main">
                      <p className="rup-entity-title">{a.addressLine1}</p>
                      <p className="rup-entity-sub">
                        {a.addressLine2 ? `${a.addressLine2}, ` : ""}
                        {a.city}, {a.state} — <strong>{a.pincode}</strong>
                      </p>
                    </div>
                    {a.isDefault && (
                      <span className="rup-badge tone-green">
                        <Check size={10} /> Default
                      </span>
                    )}
                  </div>

                  <div className="rup-entity-foot">
                    {!a.isDefault && (
                      <button
                        type="button"
                        className="rup-btn-outline"
                        disabled={busyId === `ad-${a.id}`}
                        style={{ minHeight: 34, padding: "0 13px", fontSize: 12 }}
                        onClick={() => handleSetDefaultAddress(a.id)}
                      >
                        {busyId === `ad-${a.id}` ? "Updating…" : "Make Default"}
                      </button>
                    )}
                    <button
                      type="button"
                      className="rup-btn-danger"
                      style={{ minHeight: 34, padding: "0 13px", fontSize: 12 }}
                      onClick={() => setDeleteTarget({ type: "address", id: a.id })}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ADD PHONE MODAL */}
      {showPhoneModal && (
        <div
          className="rmd-backdrop"
          onClick={() => setShowPhoneModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Add phone number"
        >
          <div className="rmd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rmd-head">
              <div className="rmd-head-left">
                <span className="rmd-head-ico">
                  <Phone size={18} />
                </span>
                <div>
                  <h3>Add Phone Number</h3>
                  <p>Used for delivery coordination</p>
                </div>
              </div>
              <button
                type="button"
                className="rmd-close"
                onClick={() => setShowPhoneModal(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div className="rmd-body">
              <div className="rup-field">
                <label className="rup-label" htmlFor="modal-phone-input">
                  10-Digit Mobile Number
                </label>
                <input
                  id="modal-phone-input"
                  type="tel"
                  maxLength={10}
                  className={`rup-input ${phoneError ? "rb-input-invalid" : ""}`}
                  value={phoneInput}
                  onChange={(e) => {
                    setPhoneInput(e.target.value.replace(/\D/g, ""));
                    if (phoneError) setPhoneError("");
                  }}
                  placeholder="9876543210"
                />
                {phoneError && <span className="rb-field-error">{phoneError}</span>}
              </div>
            </div>
            <div className="rmd-foot">
              <button
                type="button"
                className="rmd-btn-cancel"
                onClick={() => setShowPhoneModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rmd-btn-submit"
                disabled={savingPhone}
                onClick={savePhone}
              >
                {savingPhone ? "Saving…" : "Save Phone"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD ADDRESS MODAL */}
      {showAddressModal && (
        <div
          className="rmd-backdrop"
          onClick={() => setShowAddressModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Add delivery address"
        >
          <div className="rmd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rmd-head">
              <div className="rmd-head-left">
                <span className="rmd-head-ico">
                  <MapPin size={18} />
                </span>
                <div>
                  <h3>Add Delivery Address</h3>
                  <p>Nokha, Sasaram &amp; nearby Rohtas areas</p>
                </div>
              </div>
              <button
                type="button"
                className="rmd-close"
                onClick={() => setShowAddressModal(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div className="rmd-body">
              <div className="rup-field">
                <label className="rup-label" htmlFor="addr-line1">
                  Address Line 1 *
                </label>
                <input
                  id="addr-line1"
                  className={`rup-input ${addrErrors.addressLine1 ? "rb-input-invalid" : ""}`}
                  value={addressInput.addressLine1}
                  onChange={(e) => {
                    setAddressInput({ ...addressInput, addressLine1: e.target.value });
                    if (addrErrors.addressLine1) setAddrErrors((p) => ({ ...p, addressLine1: "" }));
                  }}
                  placeholder="House no., Building"
                />
                {addrErrors.addressLine1 && <span className="rb-field-error">{addrErrors.addressLine1}</span>}
              </div>
              <div className="rup-field">
                <label className="rup-label" htmlFor="addr-line2">
                  Address Line 2 (Optional)
                </label>
                <input
                  id="addr-line2"
                  className="rup-input"
                  value={addressInput.addressLine2}
                  onChange={(e) =>
                    setAddressInput({ ...addressInput, addressLine2: e.target.value })
                  }
                  placeholder="Street, Landmark"
                />
              </div>
              <div className="rup-row-2">
                <div className="rup-field">
                  <label className="rup-label" htmlFor="addr-city">
                    City *
                  </label>
                  <input
                    id="addr-city"
                    className={`rup-input ${addrErrors.city ? "rb-input-invalid" : ""}`}
                    value={addressInput.city}
                    onChange={(e) => {
                      setAddressInput({ ...addressInput, city: e.target.value });
                      if (addrErrors.city) setAddrErrors((p) => ({ ...p, city: "" }));
                    }}
                    placeholder="Nokha"
                  />
                  {addrErrors.city && <span className="rb-field-error">{addrErrors.city}</span>}
                </div>
                <div className="rup-field">
                  <label className="rup-label" htmlFor="addr-state">
                    State *
                  </label>
                  <input
                    id="addr-state"
                    className={`rup-input ${addrErrors.state ? "rb-input-invalid" : ""}`}
                    value={addressInput.state}
                    onChange={(e) => {
                      setAddressInput({ ...addressInput, state: e.target.value });
                      if (addrErrors.state) setAddrErrors((p) => ({ ...p, state: "" }));
                    }}
                    placeholder="Bihar"
                  />
                  {addrErrors.state && <span className="rb-field-error">{addrErrors.state}</span>}
                </div>
              </div>
              <div className="rup-field">
                <label className="rup-label" htmlFor="addr-pin">
                  Pincode *
                </label>
                <input
                  id="addr-pin"
                  className={`rup-input ${addrErrors.pincode ? "rb-input-invalid" : ""}`}
                  maxLength={6}
                  value={addressInput.pincode}
                  onChange={(e) => {
                    setAddressInput({
                      ...addressInput,
                      pincode: e.target.value.replace(/\D/g, ""),
                    });
                    if (addrErrors.pincode) setAddrErrors((p) => ({ ...p, pincode: "" }));
                  }}
                  placeholder="802215"
                />
                {addrErrors.pincode && <span className="rb-field-error">{addrErrors.pincode}</span>}
              </div>
            </div>
            <div className="rmd-foot">
              <button
                type="button"
                className="rmd-btn-cancel"
                onClick={() => setShowAddressModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rmd-btn-submit"
                disabled={savingAddr}
                onClick={saveAddress}
              >
                {savingAddr ? "Saving…" : "Save Address"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div
          className="rmd-backdrop"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm deletion"
        >
          <div className="rmd-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="rmd-head">
              <div className="rmd-head-left">
                <span className="rmd-head-ico">
                  <AlertTriangle size={18} />
                </span>
                <div>
                  <h3>Confirm Deletion</h3>
                  <p>Saved {deleteTarget.type}</p>
                </div>
              </div>
              <button
                type="button"
                className="rmd-close"
                onClick={() => setDeleteTarget(null)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div className="rmd-body">
              <p style={{ margin: 0, color: "#4a3a3f", fontSize: "0.9rem", lineHeight: 1.55 }}>
                Are you sure you want to remove this saved {deleteTarget.type}?
                This action cannot be undone.
              </p>
            </div>
            <div className="rmd-foot">
              <button
                type="button"
                className="rmd-btn-cancel"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rmd-btn-submit"
                disabled={busyId === `del-${deleteTarget.id}`}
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
