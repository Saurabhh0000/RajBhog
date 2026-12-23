// src/pages/ProfileSetupDialog.jsx
import { Fragment, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";

import { updateFullName } from "../api/user/profileApi";
import { addPhone } from "../api/user/phoneApi";
import { addAddress } from "../api/user/addressApi";
import { getErrorMessage } from "../utils/getErrorMessage";
import {
  firstError,
  validateName,
  validatePhone,
  validatePincode,
  validateText,
} from "../utils/validators";
import "../styles/UserPortal.css";

const STEPS = [
  { num: 1, label: "Profile", title: "Complete Your Profile", sub: "Let's start with your full name", Icon: User },
  { num: 2, label: "Phone", title: "Add Phone Number", sub: "Your primary doorstep delivery contact", Icon: Phone },
  { num: 3, label: "Address", title: "Add Delivery Address", sub: "Where should we deliver your groceries?", Icon: MapPin },
];

export default function ProfileSetupDialog({ open, onSuccess }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState({});
  const [address, setAddress] = useState({
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
  });

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const current = STEPS[step - 1] || STEPS[0];
  const StepIcon = current.Icon;

  const handleName = async () => {
    const err = validateName(fullName, { label: "Full name", required: true, min: 3, max: 80 });
    if (err) {
      setErrors({ fullName: err });
      toast.error(err);
      return;
    }
    setErrors({});
    const trimmed = fullName.trim();
    try {
      setLoading(true);
      await updateFullName(trimmed);
      localStorage.setItem("fullName", trimmed);
      setStep(2);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update your name."));
    } finally {
      setLoading(false);
    }
  };

  const handlePhone = async () => {
    const clean = phone.replace(/\D/g, "");
    const err = validatePhone(clean, { label: "Mobile number", required: true, strictIndian: true });
    if (err) {
      setErrors({ phone: err });
      toast.error(err);
      return;
    }
    setErrors({});
    try {
      setLoading(true);
      await addPhone({ phoneNumber: clean });
      setStep(3);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save phone number."));
    } finally {
      setLoading(false);
    }
  };

  const handleAddress = async () => {
    const { addressLine1, city, state, pincode } = address;
    const nextErrors = {
      addressLine1: validateText(addressLine1, { label: "Address Line 1", required: true, min: 5, max: 200 }),
      city: validateText(city, { label: "City", required: true, min: 2, max: 80 }),
      state: validateText(state, { label: "State", required: true, min: 2, max: 80 }),
      pincode: validatePincode(pincode, { required: true }),
    };
    setErrors(nextErrors);
    const first = firstError(nextErrors);
    if (first) {
      toast.error(first);
      return;
    }
    try {
      setLoading(true);
      await addAddress({
        addressLine1: addressLine1.trim(),
        addressLine2: address.addressLine2.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
      });
      const firstName = fullName.trim().split(" ")[0] || "Friend";
      toast.success(`Welcome ${firstName} — your profile is ready!`);
      setTimeout(() => {
        onSuccess?.();
        navigate("/user/dashboard");
      }, 650);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save your address."));
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="rmd-backdrop" role="dialog" aria-modal="true" aria-label={current.title}>
      <div className="rmd-modal" style={{ maxWidth: 500 }}>
        <div className="rmd-head">
          <div className="rmd-head-left">
            <span className="rmd-head-ico">
              <StepIcon size={18} />
            </span>
            <div>
              <h3>{current.title}</h3>
              <p>{current.sub}</p>
            </div>
          </div>
        </div>

        <div className="rup-psd-steps">
          {STEPS.map((s, idx) => {
            const done = s.num < step;
            const active = s.num === step;
            return (
              <Fragment key={s.num}>
                <span
                  className={`rup-psd-step ${done ? "is-done" : ""} ${active ? "is-active" : ""}`}
                >
                  <span className="rup-psd-dot">
                    {done ? <Check size={14} strokeWidth={3} /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </span>
                {idx < STEPS.length - 1 && (
                  <span className={`rup-psd-line ${done ? "is-done" : ""}`} />
                )}
              </Fragment>
            );
          })}
        </div>

        <div className="rmd-body">
          {step === 1 && (
            <div className="rup-field">
              <label className="rup-label" htmlFor="psd-name">
                Full Name *
              </label>
              <div className="rup-input-wrap">
                <User size={16} className="rup-input-ico" />
                <input
                  id="psd-name"
                  type="text"
                  className={`rup-input has-ico ${errors.fullName ? "rb-input-invalid" : ""}`}
                  placeholder="e.g. Ananya Sharma"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((p) => ({ ...p, fullName: "" }));
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleName()}
                  autoFocus
                />
              </div>
              {errors.fullName && <span className="rb-field-error">{errors.fullName}</span>}
            </div>
          )}

          {step === 2 && (
            <div className="rup-field">
              <label className="rup-label" htmlFor="psd-phone">
                10-Digit Mobile Number *
              </label>
              <div className="rup-input-wrap">
                <Phone size={16} className="rup-input-ico" />
                <input
                  id="psd-phone"
                  type="tel"
                  maxLength={10}
                  className={`rup-input has-ico ${errors.phone ? "rb-input-invalid" : ""}`}
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, ""));
                    if (errors.phone) setErrors((p) => ({ ...p, phone: "" }));
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handlePhone()}
                  autoFocus
                />
              </div>
              {errors.phone && <span className="rb-field-error">{errors.phone}</span>}
            </div>
          )}

          {step === 3 && (
            <>
              <div className="rup-field">
                <label className="rup-label" htmlFor="psd-addr1">
                  Address Line 1 *
                </label>
                <input
                  id="psd-addr1"
                  type="text"
                  className={`rup-input ${errors.addressLine1 ? "rb-input-invalid" : ""}`}
                  placeholder="House / Flat / Building"
                  value={address.addressLine1}
                  onChange={(e) => {
                    setAddress({ ...address, addressLine1: e.target.value });
                    if (errors.addressLine1) setErrors((p) => ({ ...p, addressLine1: "" }));
                  }}
                />
                {errors.addressLine1 && <span className="rb-field-error">{errors.addressLine1}</span>}
              </div>

              <div className="rup-field">
                <label className="rup-label" htmlFor="psd-addr2">
                  Address Line 2 (Optional)
                </label>
                <input
                  id="psd-addr2"
                  type="text"
                  className="rup-input"
                  placeholder="Street / Area / Landmark"
                  value={address.addressLine2}
                  onChange={(e) =>
                    setAddress({ ...address, addressLine2: e.target.value })
                  }
                />
              </div>

              <div className="rup-row-2">
                <div className="rup-field">
                  <label className="rup-label" htmlFor="psd-city">
                    City *
                  </label>
                  <input
                    id="psd-city"
                    type="text"
                    className={`rup-input ${errors.city ? "rb-input-invalid" : ""}`}
                    placeholder="Nokha"
                    value={address.city}
                    onChange={(e) => {
                      setAddress({ ...address, city: e.target.value });
                      if (errors.city) setErrors((p) => ({ ...p, city: "" }));
                    }}
                  />
                  {errors.city && <span className="rb-field-error">{errors.city}</span>}
                </div>
                <div className="rup-field">
                  <label className="rup-label" htmlFor="psd-state">
                    State *
                  </label>
                  <input
                    id="psd-state"
                    type="text"
                    className={`rup-input ${errors.state ? "rb-input-invalid" : ""}`}
                    placeholder="Bihar"
                    value={address.state}
                    onChange={(e) => {
                      setAddress({ ...address, state: e.target.value });
                      if (errors.state) setErrors((p) => ({ ...p, state: "" }));
                    }}
                  />
                  {errors.state && <span className="rb-field-error">{errors.state}</span>}
                </div>
              </div>

              <div className="rup-field">
                <label className="rup-label" htmlFor="psd-pin">
                  Pincode *
                </label>
                <input
                  id="psd-pin"
                  type="text"
                  className={`rup-input ${errors.pincode ? "rb-input-invalid" : ""}`}
                  placeholder="802215"
                  maxLength={6}
                  value={address.pincode}
                  onChange={(e) => {
                    setAddress({
                      ...address,
                      pincode: e.target.value.replace(/\D/g, ""),
                    });
                    if (errors.pincode) setErrors((p) => ({ ...p, pincode: "" }));
                  }}
                />
                {errors.pincode && <span className="rb-field-error">{errors.pincode}</span>}
              </div>
            </>
          )}

          <p
            style={{
              margin: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              fontSize: "0.76rem",
              fontWeight: 600,
              color: "#766267",
            }}
          >
            <ShieldCheck size={13} color="#15803d" />
            Step {step} of {STEPS.length} — your details stay private &amp; secure
          </p>
        </div>

        <div className="rmd-foot">
          {step > 1 ? (
            <button
              type="button"
              className="rmd-btn-cancel"
              disabled={loading}
              onClick={() => setStep((s) => s - 1)}
            >
              <ArrowLeft size={14} /> Back
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="rmd-btn-submit"
            disabled={loading}
            onClick={
              step === 1 ? handleName : step === 2 ? handlePhone : handleAddress
            }
          >
            {loading ? (
              "Saving…"
            ) : step === 3 ? (
              <>
                <Check size={15} /> Complete Setup
              </>
            ) : (
              <>
                Continue <ArrowRight size={15} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
