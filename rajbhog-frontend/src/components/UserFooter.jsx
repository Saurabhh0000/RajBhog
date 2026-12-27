import { Link } from "react-router-dom";
import { APP_BUILD_TITLE, APP_VERSION_FULL } from "../config/release";
import { ArrowUp, Mail, MapPin, Phone, ShieldCheck, Truck, Wallet } from "lucide-react";
import "../styles/UserFooter.css";

export default function UserFooter() {
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="uf-footer" role="contentinfo">
      <span className="uf-accent" aria-hidden="true" />

      <div className="uf-inner">
        <div className="uf-grid">
          {/* BRAND */}
          <div className="uf-col uf-col--brand">
            <Link to="/user/dashboard" className="uf-brand">
              <span className="uf-brand-row">
                <img src="/rajbhog-brand-logo.png" alt="" className="uf-brand-logo" aria-hidden="true" />
                <span className="uf-brand-lockup">
                  <span className="uf-brand-word">
                    <span className="uf-word-raj">RAJ</span>
                    <span className="uf-word-bhog">BHOG</span>
                  </span>
                  <span className="uf-tagline">जो भी खाए, दोस्त बन जाए</span>
                </span>
              </span>
            </Link>
            <div className="uf-trust">
              <span>
                <ShieldCheck size={12} /> Quality Checked
              </span>
              <span>
                <Truck size={12} /> Local Delivery
              </span>
              <span>
                <Wallet size={12} /> Instant Refunds
              </span>
            </div>
          </div>

          {/* SHOP */}
          <div className="uf-col">
            <h4>Shop</h4>
            <Link to="/user/dashboard">Dashboard</Link>
            <Link to="/user/categories">All Categories</Link>
            <Link to="/user/cart">My Cart</Link>
            <Link to="/user/orders">My Orders</Link>
          </div>

          {/* ACCOUNT */}
          <div className="uf-col">
            <h4>Account &amp; Policies</h4>
            <Link to="/user/wallet">Wallet</Link>
            <Link to="/user/support">Support</Link>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms">Terms &amp; Conditions</Link>
          </div>

          {/* CONTACT */}
          <div className="uf-col">
            <h4>Store Contact</h4>
            <span className="uf-contact-item">
              <MapPin size={13} /> Nokha, Sasaram, Bihar
            </span>
            <a href="tel:+919876543210" className="uf-contact-item">
              <Phone size={13} /> +91 98765 43210
            </a>
            <a href="mailto:rajbhogstore@gmail.com" className="uf-contact-item">
              <Mail size={13} /> rajbhogstore@gmail.com
            </a>
          </div>
        </div>

        <div className="uf-bottom">
          <p className="uf-copy">
            © <strong>{year}</strong> RAJBHOG. All rights reserved. ·{" "}
            <span title={APP_BUILD_TITLE}>{APP_VERSION_FULL}</span>
          </p>
          <button
            type="button"
            className="uf-top-btn"
            onClick={scrollToTop}
            aria-label="Scroll to top"
          >
            <ArrowUp size={13} />
            <span>Back to top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
