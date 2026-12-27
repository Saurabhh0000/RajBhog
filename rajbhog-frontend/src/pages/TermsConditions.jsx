import { Link } from "react-router-dom";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import Navbar from "../components/Navbar";
import { APP_VERSION } from "../config/release";
import { usePageSeo } from "../utils/usePageSeo";
import "../styles/LegalPages.css";

export default function TermsConditions() {
  usePageSeo({
    title: "Terms & Conditions — RAJBHOG | Nokha & Sasaram",
    description:
      "Review RAJBHOG's ordering, 10 km delivery hours (7 AM–9:30 PM), OTP handover verification, payment, and refund terms.",
    canonicalPath: "/terms",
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
            <li aria-current="page">Terms &amp; Conditions</li>
          </ol>
        </nav>

        <article className="rblg-card">
          <header className="rblg-header">
            <div className="rblg-badge">
              <FileText size={14} aria-hidden="true" />
              <span>Store &amp; Delivery Terms</span>
            </div>
            <h1 className="rblg-title">
              Terms &amp; <em>Conditions</em>
            </h1>
            <p className="rblg-meta">
              RAJBHOG Stores · Nokha, Sasaram, Bihar (802215) · {APP_VERSION}
            </p>
          </header>

          <div className="rblg-sections">
            <section className="rblg-section">
              <h2>1. Service Area &amp; Operating Hours</h2>
              <p>
                RAJBHOG accepts and delivers online kirana orders daily between <strong>7:00 AM and 9:30 PM IST</strong> within a <strong>10 km radius</strong> of Nokha, Sasaram, Bihar. Orders placed outside operating hours or during scheduled maintenance are paused until service resumes.
              </p>
            </section>

            <section className="rblg-section">
              <h2>2. Pricing, Stock &amp; Coupons</h2>
              <p>
                All product prices are listed in Indian Rupees (INR). While we verify stock before dispatch, occasional pack or weight adjustments may occur for fresh staples. Promotional coupon codes apply only to eligible carts, minimum order thresholds, and user tiers.
              </p>
            </section>

            <section className="rblg-section">
              <h2>3. Payments &amp; RAJBHOG Wallet</h2>
              <ul>
                <li>Accepted modes include UPI, Credit/Debit Cards, NetBanking (via Razorpay), RAJBHOG Wallet, and Cash on Delivery (subject to store availability).</li>
                <li>Promotional wallet credits carry an expiry date displayed in your Wallet dashboard and expire automatically if unused after the validity window.</li>
              </ul>
            </section>

            <section className="rblg-section">
              <h2>4. OTP-Verified Handover</h2>
              <p>
                When an order is marked Out for Delivery, a 4-digit delivery OTP is generated for your order. Please inspect your items and share this OTP with your delivery partner only at the time of doorstep handover.
              </p>
            </section>

            <section className="rblg-section">
              <h2>5. Cancellations, Returns &amp; Refunds</h2>
              <p>
                Orders not delivered within 24 hours are automatically cancelled and any prepaid or wallet-paid amount is refunded directly to your RAJBHOG Wallet. Eligible return requests may be raised from your Order Details page and are picked up by an assigned delivery partner.
              </p>
            </section>

            <section className="rblg-section">
              <h2>6. Contact &amp; Disputes</h2>
              <p>
                For order disputes, billing questions, or feedback, reach us at{" "}
                <a href="mailto:rajbhogstore@gmail.com">rajbhogstore@gmail.com</a> or via{" "}
                <Link to="/contact">Contact Us</Link>.
              </p>
            </section>
          </div>

          <div className="rblg-footer-nav">
            <Link to="/" className="rblg-btn rblg-btn--secondary">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to Store</span>
            </Link>
            <Link to="/privacy-policy" className="rblg-btn rblg-btn--primary">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Read Privacy Policy</span>
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
