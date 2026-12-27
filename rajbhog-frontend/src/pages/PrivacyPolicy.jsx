import { Link } from "react-router-dom";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import Navbar from "../components/Navbar";
import { APP_VERSION } from "../config/release";
import { usePageSeo } from "../utils/usePageSeo";
import "../styles/LegalPages.css";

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
        <nav aria-label="Breadcrumb" className="rblg-breadcrumb">
          <ol>
            <li>
              <Link to="/">Home</Link>
            </li>
            <li aria-current="page">Privacy Policy</li>
          </ol>
        </nav>

        <article className="rblg-card">
          <header className="rblg-header">
            <div className="rblg-badge">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Data Protection &amp; Trust</span>
            </div>
            <h1 className="rblg-title">
              Privacy <em>Policy</em>
            </h1>
            <p className="rblg-meta">
              RAJBHOG Stores · Nokha, Sasaram, Bihar (802215) · {APP_VERSION}
            </p>
          </header>

          <div className="rblg-sections">
            <section className="rblg-section">
              <h2>1. Information We Collect</h2>
              <p>
                When you browse RAJBHOG, sign in via Email OTP or Google, or place a grocery order, we collect only the details needed to fulfill your delivery and support your account:
              </p>
              <ul>
                <li>Account details: full name, email address, and 10-digit mobile number.</li>
                <li>Delivery information: saved street address, landmark, and optional GPS coordinates to verify our 10 km Nokha–Sasaram delivery radius.</li>
                <li>Order and wallet records: purchased items, invoice history, refund credits, and support tickets.</li>
              </ul>
            </section>

            <section className="rblg-section">
              <h2>2. Payments &amp; Security</h2>
              <p>
                Online payments (UPI, Cards, and NetBanking) are processed securely through Razorpay. RAJBHOG does not store your full card numbers, CVV, or UPI PIN on its servers. Every account session uses encrypted HTTPS transport and passwordless 6-digit OTP or Google authentication.
              </p>
            </section>

            <section className="rblg-section">
              <h2>3. Location &amp; Live Delivery Tracking</h2>
              <p>
                If you grant browser location permission, coordinates are used strictly to verify delivery availability within 10 km of our Nokha store and to help your assigned delivery partner locate your doorstep accurately.
              </p>
            </section>

            <section className="rblg-section">
              <h2>4. Emails, WhatsApp Alerts &amp; Opt-Out</h2>
              <p>
                We send essential order confirmations, 4-digit delivery OTPs, invoices, and wallet refund alerts. Promotional festival emails or WhatsApp offers are sent only when you subscribe or hold an active account, and you may opt out anytime by contacting our support team.
              </p>
            </section>

            <section className="rblg-section">
              <h2>5. Data Sharing &amp; Retention</h2>
              <p>
                We never sell or rent customer data to third parties. Relevant order contact details are shared only with the assigned RAJBHOG delivery partner during active delivery or return pickup.
              </p>
            </section>

            <section className="rblg-section">
              <h2>6. Contact for Privacy Requests</h2>
              <p>
                To update or delete your account information, write to{" "}
                <a href="mailto:rajbhogstore@gmail.com">rajbhogstore@gmail.com</a> or visit our{" "}
                <Link to="/contact">Contact Us</Link> page.
              </p>
            </section>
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
        </article>
      </main>
    </div>
  );
}
