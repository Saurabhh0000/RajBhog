import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  EyeOff,
  FileText,
  Lock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import Navbar from "../components/Navbar";
import { APP_VERSION } from "../config/release";
import { usePageSeo } from "../utils/usePageSeo";
import "../styles/LegalPages.css";

const SECTIONS = [
  { id: "sec-1", num: "01", title: "Information We Collect" },
  { id: "sec-2", num: "02", title: "Payments & Security" },
  { id: "sec-3", num: "03", title: "Location & Live Tracking" },
  { id: "sec-4", num: "04", title: "Emails, WhatsApp & Opt-Out" },
  { id: "sec-5", num: "05", title: "Data Sharing & Retention" },
  { id: "sec-6", num: "06", title: "Privacy Requests & Contact" },
];

export default function PrivacyPolicy() {
  usePageSeo({
    title: "Privacy Policy — RAJBHOG | Nokha & Sasaram",
    description:
      "Read how RAJBHOG collects, protects, and uses your contact details, delivery address, GPS radius check, and payment information.",
    canonicalPath: "/privacy-policy",
  });

  return (
    <div className="rblg-page">
      <Navbar />

      <main id="main-content" className="rblg-main">
        <section className="rblg-hero">
          <div className="rblg-container">
            <nav aria-label="Breadcrumb" className="rblg-breadcrumb">
              <ol>
                <li>
                  <Link to="/">Home</Link>
                </li>
                <li aria-current="page">Privacy Policy</li>
              </ol>
            </nav>

            <div className="rblg-hero-row">
              <div>
                <div className="rblg-badge">
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>Data Protection &amp; Customer Trust</span>
                </div>
                <h1 className="rblg-title">
                  Privacy <em>Policy</em>
                </h1>
                <p className="rblg-subtitle">
                  Plain-English commitment to how RAJBHOG collects, safeguards,
                  and uses your details across Nokha &amp; Sasaram deliveries.
                </p>
              </div>

              <div className="rblg-hero-meta">
                <span className="rblg-version-chip">
                  Effective 2026 · App {APP_VERSION}
                </span>
                <Link to="/terms" className="rblg-switch-link">
                  <span>View Terms &amp; Conditions</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="rblg-body">
          <div className="rblg-container rblg-grid">
            <aside className="rblg-sidebar" aria-label="Privacy Policy navigation">
              <div className="rblg-toc">
                <p className="rblg-toc-title">On this page</p>
                <ul className="rblg-toc-list">
                  {SECTIONS.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`}>
                        <span className="rblg-toc-num">{s.num}</span>
                        <span>{s.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rblg-support-card">
                <h3>Questions about your data?</h3>
                <p>
                  Contact our Nokha store desk anytime to review, update, or
                  remove your account details.
                </p>
                <Link to="/contact" className="rblg-btn rblg-btn--primary rblg-btn--sm">
                  Contact Support
                </Link>
              </div>
            </aside>

            <div className="rblg-content">
              <div className="rblg-glance">
                <div className="rblg-glance-card">
                  <span className="rblg-glance-ico" aria-hidden="true">
                    <Lock size={16} />
                  </span>
                  <strong>Razorpay &amp; OTP Secured</strong>
                  <span>We never store card numbers, CVVs, or UPI PINs on RAJBHOG servers.</span>
                </div>
                <div className="rblg-glance-card">
                  <span className="rblg-glance-ico" aria-hidden="true">
                    <EyeOff size={16} />
                  </span>
                  <strong>Zero Data Selling</strong>
                  <span>Customer contact details are never sold or rented to third parties.</span>
                </div>
                <div className="rblg-glance-card">
                  <span className="rblg-glance-ico" aria-hidden="true">
                    <MapPin size={16} />
                  </span>
                  <strong>10 km Radius Only</strong>
                  <span>Location is used strictly to verify delivery eligibility and guide riders.</span>
                </div>
              </div>

              <div className="rblg-sections">
                <article id="sec-1" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">01</span>
                    <h2>Information We Collect</h2>
                  </div>
                  <p>
                    When you browse RAJBHOG, sign in via Email OTP or Google, or place a grocery order, we collect only the details needed to fulfill your delivery and support your account:
                  </p>
                  <ul>
                    <li>Account details: full name, email address, and 10-digit mobile number.</li>
                    <li>Delivery information: saved street address, landmark, and optional GPS coordinates to verify our 10 km Nokha–Sasaram delivery radius.</li>
                    <li>Order and wallet records: purchased items, invoice history, refund credits, and support tickets.</li>
                  </ul>
                </article>

                <article id="sec-2" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">02</span>
                    <h2>Payments &amp; Security</h2>
                  </div>
                  <p>
                    Online payments (UPI, Cards, and NetBanking) are processed securely through Razorpay. RAJBHOG does not store your full card numbers, CVV, or UPI PIN on its servers. Every account session uses encrypted HTTPS transport and passwordless 6-digit OTP or Google authentication.
                  </p>
                </article>

                <article id="sec-3" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">03</span>
                    <h2>Location &amp; Live Delivery Tracking</h2>
                  </div>
                  <p>
                    If you grant browser location permission, coordinates are used strictly to verify delivery availability within 10 km of our Nokha store and to help your assigned delivery partner locate your doorstep accurately.
                  </p>
                </article>

                <article id="sec-4" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">04</span>
                    <h2>Emails, WhatsApp Alerts &amp; Opt-Out</h2>
                  </div>
                  <p>
                    We send essential order confirmations, 4-digit delivery OTPs, invoices, and wallet refund alerts. Promotional festival emails or WhatsApp offers are sent only when you subscribe or hold an active account, and you may opt out anytime by contacting our support team.
                  </p>
                </article>

                <article id="sec-5" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">05</span>
                    <h2>Data Sharing &amp; Retention</h2>
                  </div>
                  <p>
                    We never sell or rent customer data to third parties. Relevant order contact details are shared only with the assigned RAJBHOG delivery partner during active delivery or return pickup.
                  </p>
                </article>

                <article id="sec-6" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">06</span>
                    <h2>Privacy Requests &amp; Contact</h2>
                  </div>
                  <p>
                    To update or delete your account information, write to{" "}
                    <a href="mailto:rajbhogstore@gmail.com">rajbhogstore@gmail.com</a> or visit our{" "}
                    <Link to="/contact">Contact Us</Link> page.
                  </p>
                </article>
              </div>

              <div className="rblg-footer-nav">
                <Link to="/" className="rblg-btn rblg-btn--secondary">
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>Back to Store</span>
                </Link>
                <Link to="/terms" className="rblg-btn rblg-btn--primary">
                  <FileText size={15} aria-hidden="true" />
                  <span>Read Terms &amp; Conditions</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
