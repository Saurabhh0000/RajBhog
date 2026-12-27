import { Link } from "react-router-dom";
import { APP_BUILD_TITLE, APP_VERSION_FULL } from "../config/release";
import { ArrowUp, PhoneCall, ShieldAlert, Truck } from "lucide-react";
import "../styles/DeliveryFooter.css";

const RIDER_LINKS = [
  { label: "Dashboard", to: "/delivery/dashboard" },
  { label: "Deliveries", to: "/delivery/deliveries" },
  { label: "Return Pickups", to: "/delivery/pickups" },
  { label: "Attendance", to: "/delivery/attendance" },
  { label: "Earnings & Salary", to: "/delivery/earnings" },
  { label: "Completed", to: "/delivery/history" },
  { label: "Settings", to: "/delivery/settings" },
];

export default function DeliveryFooter({ riderProfile }) {
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="df-footer" role="contentinfo">
      <span className="df-accent-line" aria-hidden="true" />

      <div className="df-inner">
        <div className="df-top">
          <div className="df-brand-col">
            <Link to="/delivery/dashboard" className="df-brand">
              <img src="/rajbhog-brand-logo.png" alt="" className="df-brand-logo" aria-hidden="true" />
              <span className="df-brand-lockup">
                <span className="df-brand-word">
                  <span className="df-word-raj">RAJ</span>
                  <span className="df-word-bhog">BHOG</span>
                </span>
                <span className="df-tagline">जो भी खाए, दोस्त बन जाए</span>
              </span>
              <span className="df-role-pill">
                <Truck size={11} />
                <span>Rider Partner</span>
              </span>
            </Link>
            <p className="df-sub">
              Ride safe · Deliver fresh · Nokha, Sasaram, Bihar
            </p>
          </div>

          <nav className="df-links" aria-label="Delivery partner footer navigation">
            {RIDER_LINKS.map((item) => (
              <Link key={item.to} to={item.to} className="df-link">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="df-support-bar">
          <a href="tel:+919876543210" className="df-support-chip">
            <PhoneCall size={13} />
            <span>Store Dispatch: +91 98765 43210</span>
          </a>
          <a href="tel:112" className="df-support-chip is-sos">
            <ShieldAlert size={13} />
            <span>Emergency SOS: 112</span>
          </a>
          <Link to="/privacy-policy" className="df-support-chip">
            <span>Privacy Policy</span>
          </Link>
          <Link to="/terms" className="df-support-chip">
            <span>Terms &amp; Conditions</span>
          </Link>
        </div>

        <div className="df-bottom">
          <p className="df-copy">
            © <strong>{year}</strong> RAJBHOG Fleet Portal ·{" "}
            <span title={APP_BUILD_TITLE}>{APP_VERSION_FULL}</span>
          </p>

          <div className="df-meta">
            <span
              className={`df-duty-status ${
                riderProfile?.onDuty ? "is-on" : "is-off"
              }`}
            >
              <i className="df-duty-dot" aria-hidden="true" />
              <span>
                {riderProfile?.onDuty ? "Shift Active · On Duty" : "Shift Offline"}
              </span>
            </span>

            <button
              type="button"
              className="df-top-btn"
              onClick={scrollToTop}
              aria-label="Scroll back to top"
            >
              <ArrowUp size={13} />
              <span>Top</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
