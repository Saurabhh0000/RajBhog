import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  FileText,
  KeyRound,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import Navbar from "../components/Navbar";
import { APP_VERSION } from "../config/release";
import { usePageSeo } from "../utils/usePageSeo";
import "../styles/LegalPages.css";

const SECTIONS = [
  { id: "sec-1", num: "01", title: "Service Area & Operating Hours" },
  { id: "sec-2", num: "02", title: "Pricing, Stock & Coupons" },
  { id: "sec-3", num: "03", title: "Payments & RAJBHOG Wallet" },
  { id: "sec-4", num: "04", title: "OTP-Verified Handover" },
  { id: "sec-5", num: "05", title: "Cancellations, Returns & Refunds" },
  { id: "sec-6", num: "06", title: "Contact & Disputes" },
];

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
        <section className="rblg-hero">
          <div className="rblg-container">
            <nav aria-label="Breadcrumb" className="rblg-breadcrumb">
              <ol>
                <li>
                  <Link to="/">Home</Link>
                </li>
                <li aria-current="page">Terms &amp; Conditions</li>
              </ol>
            </nav>

            <div className="rblg-hero-row">
              <div>
                <div className="rblg-badge">
                  <FileText size={14} aria-hidden="true" />
                  <span>Store &amp; Delivery Terms</span>
                </div>
                <h1 className="rblg-title">
                  Terms &amp; <em>Conditions</em>
                </h1>
                <p className="rblg-subtitle">
                  Clear terms for ordering, 10 km same-day doorstep delivery, OTP
                  handover verification, payments, and wallet refunds.
                </p>
              </div>

              <div className="rblg-hero-meta">
                <span className="rblg-version-chip">
                  Effective 2026 · App {APP_VERSION}
                </span>
                <Link to="/privacy-policy" className="rblg-switch-link">
                  <span>View Privacy Policy</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="rblg-body">
          <div className="rblg-container rblg-grid">
            <aside className="rblg-sidebar" aria-label="Terms navigation">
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
                <h3>Need order assistance?</h3>
                <p>
                  Our local Nokha team handles billing questions, return pickups,
                  and delivery support daily.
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
                    <Clock size={16} />
                  </span>
                  <strong>7:00 AM – 9:30 PM IST</strong>
                  <span>Same-day local delivery within 10 km of Nokha &amp; Sasaram.</span>
                </div>
                <div className="rblg-glance-card">
                  <span className="rblg-glance-ico" aria-hidden="true">
                    <KeyRound size={16} />
                  </span>
                  <strong>4-Digit OTP Handover</strong>
                  <span>Share your delivery OTP only after inspecting items at your door.</span>
                </div>
                <div className="rblg-glance-card">
                  <span className="rblg-glance-ico" aria-hidden="true">
                    <RotateCcw size={16} />
                  </span>
                  <strong>24h Auto-Refund</strong>
                  <span>Undelivered orders auto-cancel at 24h with instant wallet refund.</span>
                </div>
              </div>

              <div className="rblg-sections">
                <article id="sec-1" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">01</span>
                    <h2>Service Area &amp; Operating Hours</h2>
                  </div>
                  <p>
                    RAJBHOG accepts and delivers online kirana orders daily between <strong>7:00 AM and 9:30 PM IST</strong> within a <strong>10 km radius</strong> of Nokha, Sasaram, Bihar. Orders placed outside operating hours or during scheduled maintenance are paused until service resumes.
                  </p>
                </article>

                <article id="sec-2" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">02</span>
                    <h2>Pricing, Stock &amp; Coupons</h2>
                  </div>
                  <p>
                    All product prices are listed in Indian Rupees (INR). While we verify stock before dispatch, occasional pack or weight adjustments may occur for fresh staples. Promotional coupon codes apply only to eligible carts, minimum order thresholds, and user tiers.
                  </p>
                </article>

                <article id="sec-3" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">03</span>
                    <h2>Payments &amp; RAJBHOG Wallet</h2>
                  </div>
                  <ul>
                    <li>Accepted modes include UPI, Credit/Debit Cards, NetBanking (via Razorpay), RAJBHOG Wallet, and Cash on Delivery (subject to store availability).</li>
                    <li>Promotional wallet credits carry an expiry date displayed in your Wallet dashboard and expire automatically if unused after the validity window.</li>
                  </ul>
                </article>

                <article id="sec-4" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">04</span>
                    <h2>OTP-Verified Handover</h2>
                  </div>
                  <p>
                    When an order is marked Out for Delivery, a 4-digit delivery OTP is generated for your order. Please inspect your items and share this OTP with your delivery partner only at the time of doorstep handover.
                  </p>
                </article>

                <article id="sec-5" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">05</span>
                    <h2>Cancellations, Returns &amp; Refunds</h2>
                  </div>
                  <p>
                    Orders not delivered within 24 hours are automatically cancelled and any prepaid or wallet-paid amount is refunded directly to your RAJBHOG Wallet. Eligible return requests may be raised from your Order Details page and are picked up by an assigned delivery partner.
                  </p>
                </article>

                <article id="sec-6" className="rblg-section">
                  <div className="rblg-sec-head">
                    <span className="rblg-sec-num">06</span>
                    <h2>Contact &amp; Disputes</h2>
                  </div>
                  <p>
                    For order disputes, billing questions, or feedback, reach us at{" "}
                    <a href="mailto:rajbhogstore@gmail.com">rajbhogstore@gmail.com</a> or via{" "}
                    <Link to="/contact">Contact Us</Link>.
                  </p>
                </article>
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
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
