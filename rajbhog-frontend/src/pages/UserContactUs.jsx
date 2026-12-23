import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Clock,
  Headphones,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { submitContact } from "../api/public/contactApi";
import { getMyProfile } from "../api/user/profileApi";
import { getErrorMessage } from "../utils/getErrorMessage";
import {
  firstError,
  validateEmail,
  validateName,
  validatePhone,
  validateText,
} from "../utils/validators";
import "../styles/UserPortal.css";

export default function UserContactUs() {
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  useEffect(() => {
    let active = true;
    getMyProfile()
      .then((res) => {
        if (!active || !res.data) return;
        const data = res.data;
        setProfile(data);
        setForm((prev) => ({
          ...prev,
          name: data.fullName || "",
          email: data.email || "",
        }));
      })
      .catch(() => {
        // Keep form usable even if profile prefill fails
      });
    return () => {
      active = false;
    };
  }, []);

  const onChange = (e) => {
    const { name, value } = e.target;
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    setForm((prev) => ({
      ...prev,
      [name]: name === "phone" ? value.replace(/[^\d+\s-]/g, "").slice(0, 15) : value,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      name: validateName(form.name, { label: "Full name", required: true }),
      email: validateEmail(form.email, { required: true }),
      phone: validatePhone(form.phone, { required: false, strictIndian: true }),
      subject: validateText(form.subject, { label: "Subject", required: true, min: 3, max: 150 }),
      message: validateText(form.message, { label: "Message", required: true, min: 10, max: 2000 }),
    };
    setErrors(nextErrors);
    const first = firstError(nextErrors);
    if (first) return toast.error(first);

    const cleanedPhone = form.phone.replace(/\D/g, "");
    const phonePayload =
      cleanedPhone.length === 12 && cleanedPhone.startsWith("91")
        ? cleanedPhone.slice(2)
        : cleanedPhone;

    try {
      setLoading(true);
      await submitContact({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: phonePayload,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      toast.success("Message sent! We'll reply within 24 hours");
      setErrors({});
      setForm((prev) => ({ ...prev, subject: "", message: "" }));
    } catch (err) {
      toast.error(getErrorMessage(err, "Something went wrong. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rup-page">
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Sparkles size={11} /> Local Store Care
          </span>
          <h1 className="rup-title">
            Customer <em>Support</em>
          </h1>
          <p className="rup-sub">
            Have a question about an order, delivery, or product? Reach our
            Nokha team directly — we reply within 24 hours.
          </p>
        </div>
      </section>

      <div className="rup-split">
        {/* LEFT INFO */}
        <aside className="rup-panel">
          <div className="rup-section-title">
            <span className="rup-section-ico">
              <Headphones size={18} />
            </span>
            <h2>Contact Details</h2>
          </div>

          <div className="rup-list">
            <a
              href="mailto:rajbhogstore@gmail.com"
              className="rup-row"
              style={{ textDecoration: "none" }}
            >
              <span className="rup-stat-ico tone-maroon">
                <Mail size={17} />
              </span>
              <div className="rup-row-main">
                <div className="rup-row-sub">Email Support</div>
                <div className="rup-row-title">rajbhogstore@gmail.com</div>
              </div>
            </a>

            <a
              href="tel:+919876543210"
              className="rup-row"
              style={{ textDecoration: "none" }}
            >
              <span className="rup-stat-ico tone-gold">
                <Phone size={17} />
              </span>
              <div className="rup-row-main">
                <div className="rup-row-sub">Call Us</div>
                <div className="rup-row-title">+91 98765 43210</div>
              </div>
            </a>

            <div className="rup-row">
              <span className="rup-stat-ico tone-green">
                <MapPin size={17} />
              </span>
              <div className="rup-row-main">
                <div className="rup-row-sub">Store Address</div>
                <div className="rup-row-title">
                  Nokha, Sasaram, Rohtas, Bihar — 802215
                </div>
              </div>
            </div>
          </div>

          <div className="rup-mini-grid">
            <span className="rup-badge tone-amber">
              <Clock size={11} /> 24-hr reply
            </span>
            <span className="rup-badge tone-green">
              <ShieldCheck size={11} /> Secure &amp; private
            </span>
          </div>
        </aside>

        {/* RIGHT FORM */}
        <section className="rup-panel">
          <div className="rup-section-title">
            <span className="rup-section-ico">
              <MessageSquare size={18} />
            </span>
            <h2>Send Us a Message</h2>
          </div>

          <form
            onSubmit={submit}
            noValidate
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            <div className="rup-row-2">
              <div className="rup-field">
                <label className="rup-label" htmlFor="uc-name">
                  Full Name
                </label>
                <div className="rup-input-wrap">
                  <User size={15} className="rup-input-ico" />
                  <input
                    id="uc-name"
                    name="name"
                    type="text"
                    className={`rup-input has-ico ${errors.name ? "rb-input-invalid" : ""}`}
                    value={form.name}
                    onChange={onChange}
                    placeholder="Your full name"
                    readOnly={Boolean(profile)}
                  />
                </div>
                {errors.name && <span className="rb-field-error">{errors.name}</span>}
              </div>

              <div className="rup-field">
                <label className="rup-label" htmlFor="uc-email">
                  Email Address
                </label>
                <div className="rup-input-wrap">
                  <Mail size={15} className="rup-input-ico" />
                  <input
                    id="uc-email"
                    name="email"
                    type="email"
                    className={`rup-input has-ico ${errors.email ? "rb-input-invalid" : ""}`}
                    value={form.email}
                    onChange={onChange}
                    placeholder="you@example.com"
                    readOnly={Boolean(profile)}
                  />
                </div>
                {errors.email && <span className="rb-field-error">{errors.email}</span>}
              </div>
            </div>

            <div className="rup-row-2">
              <div className="rup-field">
                <label className="rup-label" htmlFor="uc-phone">
                  Phone (Optional)
                </label>
                <div className="rup-input-wrap">
                  <Phone size={15} className="rup-input-ico" />
                  <input
                    id="uc-phone"
                    name="phone"
                    type="tel"
                    className={`rup-input has-ico ${errors.phone ? "rb-input-invalid" : ""}`}
                    value={form.phone}
                    onChange={onChange}
                    placeholder="10-digit mobile number"
                  />
                </div>
                {errors.phone && <span className="rb-field-error">{errors.phone}</span>}
              </div>

              <div className="rup-field">
                <label className="rup-label" htmlFor="uc-subject">
                  Subject
                </label>
                <input
                  id="uc-subject"
                  name="subject"
                  type="text"
                  className={`rup-input ${errors.subject ? "rb-input-invalid" : ""}`}
                  value={form.subject}
                  onChange={onChange}
                  placeholder="Order, delivery, or product query"
                />
                {errors.subject && <span className="rb-field-error">{errors.subject}</span>}
              </div>
            </div>

            <div className="rup-field">
              <label className="rup-label" htmlFor="uc-msg">
                Message
              </label>
              <textarea
                id="uc-msg"
                name="message"
                className={`rup-textarea ${errors.message ? "rb-input-invalid" : ""}`}
                rows={4}
                maxLength={2000}
                value={form.message}
                onChange={onChange}
                placeholder="Tell us how we can help…"
              />
              {errors.message && <span className="rb-field-error">{errors.message}</span>}
            </div>

            <button
              type="submit"
              className="rup-btn-primary"
              style={{ minHeight: 44, alignSelf: "flex-start", padding: "0 26px" }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="rup-spin" />
                  <span>Sending…</span>
                </>
              ) : (
                <>
                  <Send size={15} />
                  <span>Send Message</span>
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
