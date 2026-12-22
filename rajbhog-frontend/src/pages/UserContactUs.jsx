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
import "../styles/UserPortal.css";

export default function UserContactUs() {
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState(null);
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

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Please enter your full name");
    if (!form.email.trim()) return toast.error("Please enter a valid email");
    if (!form.subject.trim()) return toast.error("Please enter a subject");
    if (!form.message.trim()) return toast.error("Please write your message");

    try {
      setLoading(true);
      await submitContact(form);
      toast.success("Message sent! We'll reply within 24 hours");
      setForm((prev) => ({ ...prev, subject: "", message: "" }));
    } catch {
      toast.error("Something went wrong. Please try again.");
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
                    className="rup-input has-ico"
                    value={form.name}
                    onChange={onChange}
                    placeholder="Your full name"
                    readOnly={Boolean(profile)}
                  />
                </div>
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
                    className="rup-input has-ico"
                    value={form.email}
                    onChange={onChange}
                    placeholder="you@example.com"
                    readOnly={Boolean(profile)}
                  />
                </div>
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
                    className="rup-input has-ico"
                    value={form.phone}
                    onChange={onChange}
                    placeholder="+91 XXXXX XXXXX"
                  />
                </div>
              </div>

              <div className="rup-field">
                <label className="rup-label" htmlFor="uc-subject">
                  Subject
                </label>
                <input
                  id="uc-subject"
                  name="subject"
                  type="text"
                  className="rup-input"
                  value={form.subject}
                  onChange={onChange}
                  placeholder="Order, delivery, or product query"
                />
              </div>
            </div>

            <div className="rup-field">
              <label className="rup-label" htmlFor="uc-msg">
                Message
              </label>
              <textarea
                id="uc-msg"
                name="message"
                className="rup-textarea"
                rows={4}
                value={form.message}
                onChange={onChange}
                placeholder="Tell us how we can help…"
              />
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
