import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { submitContact } from "../api/public/contactApi";
import { usePageSeo } from "../utils/usePageSeo";
import { getErrorMessage } from "../utils/getErrorMessage";
import {
  firstError,
  validateEmail,
  validateName,
  validatePhone,
  validateText,
} from "../utils/validators";
import Navbar from "../components/Navbar";
import ctaKitchenBannerImg from "../assets/home/cta-kitchen-banner.webp";
import "../styles/ContactUs.css";

const QUICK_TOPICS = [
  "Product Enquiry",
  "Order Help",
  "Delivery Question",
  "Bulk / Wholesale",
  "Feedback",
];

const MAX_MESSAGE = 1000;

export default function ContactUs() {
  usePageSeo({
    title: "Contact Us — RAJBHOG Kirana Store | Nokha, Sasaram",
    description:
      "Reach RAJBHOG in Nokha, Sasaram, Rohtas, Bihar (802215) for product enquiries, order support, bulk orders, and delivery questions.",
    path: "/contact",
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedMeta, setSubmittedMeta] = useState({ name: "", email: "" });
  const [errorMsg, setErrorMsg] = useState("");
  const [errors, setErrors] = useState({});

  const loggedInUser = localStorage.getItem("fullName");

  const [form, setForm] = useState({
    name: loggedInUser || "",
    email: localStorage.getItem("email") || "",
    phone: "",
    subject: "",
    message: "",
  });

  const onChange = (e) => {
    const { name, value } = e.target;
    if (name === "message" && value.length > MAX_MESSAGE) return;
    setErrorMsg("");
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    setForm((prev) => ({
      ...prev,
      [name]: name === "phone" ? value.replace(/[^\d+\s-]/g, "").slice(0, 15) : value,
    }));
  };

  const selectTopic = (topic) => {
    setErrorMsg("");
    if (errors.subject) setErrors((prev) => ({ ...prev, subject: "" }));
    setForm((prev) => ({ ...prev, subject: topic }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const nextErrors = {
      name: validateName(form.name, { label: "Full name", required: true }),
      email: validateEmail(form.email, { required: true }),
      phone: validatePhone(form.phone, { required: false, strictIndian: true }),
      subject: validateText(form.subject, { label: "Subject", required: true, min: 3, max: 150 }),
      message: validateText(form.message, { label: "Message", required: true, min: 10, max: MAX_MESSAGE }),
    };
    setErrors(nextErrors);
    const first = firstError(nextErrors);
    if (first) {
      setErrorMsg(first);
      toast.error(first);
      return;
    }

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedSubject = form.subject.trim();
    const trimmedMessage = form.message.trim();
    const cleanedPhone = form.phone.replace(/\D/g, "");
    const phonePayload =
      cleanedPhone.length === 12 && cleanedPhone.startsWith("91")
        ? cleanedPhone.slice(2)
        : cleanedPhone;

    try {
      setLoading(true);
      await submitContact({
        name: trimmedName,
        email: trimmedEmail,
        phone: phonePayload,
        subject: trimmedSubject,
        message: trimmedMessage,
      });
      toast.success("Support request submitted successfully!");
      setSubmittedMeta({ name: trimmedName, email: trimmedEmail });
      setSubmitted(true);
      setErrors({});
      setForm((prev) => ({
        ...prev,
        subject: "",
        message: "",
      }));
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to submit your request. Please try again.");
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSendAnother = () => {
    setSubmitted(false);
    setErrorMsg("");
  };

  return (
    <div className="rbc-root">
      <Navbar />

      <main className="rbc-page">
        <span className="rbc-watermark" aria-hidden="true">
          CONNECT
        </span>

        <div className="rbc-container">
          {/* Unified Split Shell — fits cleanly within viewport */}
          <div className="rbc-shell">
            {/* LEFT — ROYAL INFO CARD */}
            <aside className="rbc-info-card">
              <img
                src={ctaKitchenBannerImg}
                alt="RAJBHOG kitchen staples and pantry essentials banner"
                className="rbc-info-bg"
              />
              <div className="rbc-info-scrim" aria-hidden="true" />

              <div className="rbc-info-inner">
                <div className="rbc-info-intro">
                  <span className="rbc-eyebrow-dark">
                    <Sparkles size={11} />
                    <span>Customer Care</span>
                  </span>
                  <h1>
                    Get in touch with <em>RAJBHOG</em>
                  </h1>
                  <p>
                    Questions about products, orders, delivery or bulk
                    enquiries? Our local team responds within 24 hours.
                  </p>
                </div>

                {loggedInUser && (
                  <div className="rbc-user-chip">
                    <span className="rbc-user-avatar" aria-hidden="true">
                      <User size={16} />
                    </span>
                    <div className="rbc-user-meta">
                      <span>Signed in as</span>
                      <strong>{loggedInUser}</strong>
                    </div>
                    <CheckCircle2 size={17} className="rbc-user-verified" />
                  </div>
                )}

                <div className="rbc-methods">
                  <a
                    href="mailto:rajbhogstore@gmail.com"
                    className="rbc-method"
                  >
                    <span className="rbc-method-icon" aria-hidden="true">
                      <Mail size={18} />
                    </span>
                    <div className="rbc-method-body">
                      <span className="rbc-method-label">Email Us</span>
                      <strong>rajbhogstore@gmail.com</strong>
                    </div>
                  </a>

                  <a href="tel:+919876543210" className="rbc-method">
                    <span className="rbc-method-icon" aria-hidden="true">
                      <Phone size={18} />
                    </span>
                    <div className="rbc-method-body">
                      <span className="rbc-method-label">Call Us</span>
                      <strong>+91 98765 43210</strong>
                    </div>
                  </a>

                  <div className="rbc-method">
                    <span className="rbc-method-icon" aria-hidden="true">
                      <MapPin size={18} />
                    </span>
                    <div className="rbc-method-body">
                      <span className="rbc-method-label">Visit Our Store</span>
                      <strong>
                        Nokha, Sasaram, Rohtas
                        <br />
                        Bihar — 802215
                      </strong>
                    </div>
                  </div>

                  <div className="rbc-method">
                    <span className="rbc-method-icon" aria-hidden="true">
                      <Clock size={18} />
                    </span>
                    <div className="rbc-method-body">
                      <span className="rbc-method-label">Response Time</span>
                      <strong>Typically within 24 hours</strong>
                    </div>
                  </div>
                </div>

                <div className="rbc-guarantees">
                  <span>
                    <CheckCircle2 size={14} /> Direct local support
                  </span>
                  <span>
                    <ShieldCheck size={14} /> Private &amp; confidential
                  </span>
                </div>
              </div>
            </aside>

            {/* RIGHT — MODERN FORM CARD */}
            <section className="rbc-form-card" aria-label="Contact form">
              {submitted ? (
                <div className="rbc-success">
                  <div className="rbc-success-icon" aria-hidden="true">
                    <CheckCircle2 size={34} />
                  </div>
                  <h2>
                    Thank you, <em>{submittedMeta.name}!</em>
                  </h2>
                  <p>
                    Your message has been received. We&apos;ll reply to{" "}
                    <strong>{submittedMeta.email}</strong> within 24 hours.
                  </p>
                  <div className="rbc-success-actions">
                    <button
                      type="button"
                      className="rbc-btn-primary"
                      onClick={handleSendAnother}
                    >
                      <RotateCcw size={16} />
                      <span>Send another message</span>
                    </button>
                    <Link to="/" className="rbc-btn-outline">
                      <span>Explore Store</span>
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <div className="rbc-form-head">
                    <span className="rbc-form-badge">
                      <MessageSquare size={12} />
                      <span>Send a Message</span>
                    </span>
                    <h2>Submit a Support Request</h2>
                    <p>
                      Fill out the details below and we&apos;ll get back to you
                      shortly.
                    </p>
                  </div>

                  {errorMsg && (
                    <div className="rbc-alert" role="alert">
                      <AlertCircle size={16} />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* Quick topic selector */}
                  <div className="rbc-topics">
                    <span className="rbc-topics-label">Quick topic</span>
                    <div className="rbc-topic-chips">
                      {QUICK_TOPICS.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          className={`rbc-topic-chip ${
                            form.subject === topic ? "is-active" : ""
                          }`}
                          onClick={() => selectTopic(topic)}
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>

                  <form className="rbc-form" onSubmit={submit} noValidate>
                    <div className="rbc-row-2">
                      <div className="rbc-field">
                        <label htmlFor="name">
                          Full Name <span className="rbc-req">*</span>
                        </label>
                        <div className="rbc-input-wrap">
                          <User size={16} className="rbc-input-icon" aria-hidden="true" />
                          <input
                            id="name"
                            name="name"
                            type="text"
                            value={form.name}
                            onChange={onChange}
                            placeholder="Your full name"
                            autoComplete="name"
                            className={errors.name ? "rb-input-invalid" : ""}
                            aria-invalid={Boolean(errors.name)}
                            required
                          />
                        </div>
                        {errors.name && <span className="rb-field-error">{errors.name}</span>}
                      </div>

                      <div className="rbc-field">
                        <label htmlFor="email">
                          Email Address <span className="rbc-req">*</span>
                        </label>
                        <div className="rbc-input-wrap">
                          <Mail size={16} className="rbc-input-icon" aria-hidden="true" />
                          <input
                            id="email"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={onChange}
                            placeholder="you@example.com"
                            autoComplete="email"
                            inputMode="email"
                            className={errors.email ? "rb-input-invalid" : ""}
                            aria-invalid={Boolean(errors.email)}
                            required
                          />
                        </div>
                        {errors.email && <span className="rb-field-error">{errors.email}</span>}
                      </div>
                    </div>

                    <div className="rbc-row-2">
                      <div className="rbc-field">
                        <label htmlFor="phone">
                          Phone Number{" "}
                          <span className="rbc-opt">(optional)</span>
                        </label>
                        <div className="rbc-input-wrap">
                          <Phone size={16} className="rbc-input-icon" aria-hidden="true" />
                          <input
                            id="phone"
                            name="phone"
                            type="tel"
                            value={form.phone}
                            onChange={onChange}
                            placeholder="10-digit mobile number"
                            autoComplete="tel"
                            inputMode="tel"
                            className={errors.phone ? "rb-input-invalid" : ""}
                            aria-invalid={Boolean(errors.phone)}
                          />
                        </div>
                        {errors.phone && <span className="rb-field-error">{errors.phone}</span>}
                      </div>

                      <div className="rbc-field">
                        <label htmlFor="subject">
                          Subject <span className="rbc-req">*</span>
                        </label>
                        <div className="rbc-input-wrap">
                          <MessageSquare
                            size={16}
                            className="rbc-input-icon"
                            aria-hidden="true"
                          />
                          <input
                            id="subject"
                            name="subject"
                            type="text"
                            value={form.subject}
                            onChange={onChange}
                            placeholder="How can we help?"
                            className={errors.subject ? "rb-input-invalid" : ""}
                            aria-invalid={Boolean(errors.subject)}
                            required
                          />
                        </div>
                        {errors.subject && <span className="rb-field-error">{errors.subject}</span>}
                      </div>
                    </div>

                    <div className="rbc-field">
                      <div className="rbc-label-row">
                        <label htmlFor="message">
                          Message <span className="rbc-req">*</span>
                        </label>
                        <span className="rbc-char-count">
                          {form.message.length}/{MAX_MESSAGE}
                        </span>
                      </div>
                      <textarea
                        id="message"
                        name="message"
                        rows={4}
                        value={form.message}
                        onChange={onChange}
                        placeholder="Share details about your question, product enquiry or order..."
                        className={errors.message ? "rb-input-invalid" : ""}
                        aria-invalid={Boolean(errors.message)}
                        required
                      />
                      {errors.message && <span className="rb-field-error">{errors.message}</span>}
                    </div>

                    <div className="rbc-submit-row">
                      <button
                        type="submit"
                        className="rbc-btn-primary rbc-submit-btn"
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            <span className="rbc-spinner" aria-hidden="true" />
                            <span>Sending message…</span>
                          </>
                        ) : (
                          <>
                            <Send size={16} />
                            <span>Send Message</span>
                          </>
                        )}
                      </button>
                      <p className="rbc-privacy-note">
                        <ShieldCheck size={13} />
                        <span>
                          Your details are used only to respond to your enquiry.
                        </span>
                      </p>
                    </div>
                  </form>
                </>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
