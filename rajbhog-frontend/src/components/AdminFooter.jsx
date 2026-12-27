import { Link } from "react-router-dom";
import { APP_BUILD_TITLE, APP_VERSION_FULL } from "../config/release";
import { ArrowUp, ExternalLink, ShieldCheck } from "lucide-react";
import { adminRoute } from "../routes/adminPath";
import "../styles/AdminFooter.css";

const QUICK_LINKS = [
  { label: "Dashboard", to: adminRoute("dashboard") },
  { label: "Orders", to: adminRoute("orders") },
  { label: "Products", to: adminRoute("products") },
  { label: "Categories", to: adminRoute("categories") },
  { label: "Payments", to: adminRoute("payments") },
  { label: "Settings", to: adminRoute("settings") },
];

export default function AdminFooter() {
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="af-footer" role="contentinfo">
      <span className="af-accent-line" aria-hidden="true" />

      <div className="af-inner">
        {/* TOP ROW: Brand + Admin Quick Links */}
        <div className="af-top">
          <div className="af-brand-col">
            <Link to={adminRoute("dashboard")} className="af-brand" aria-label="RAJBHOG Admin Dashboard">
              <img src="/rajbhog-brand-logo.png" alt="" className="af-brand-logo" aria-hidden="true" />
              <span className="af-brand-lockup">
                <span className="af-brand-word">
                  <span className="af-word-raj">RAJ</span>
                  <span className="af-word-bhog">BHOG</span>
                </span>
                <span className="af-tagline">जो भी खाए, दोस्त बन जाए</span>
              </span>
              <span className="af-brand-tag">Admin Console</span>
            </Link>
          </div>

          <nav className="af-links" aria-label="Admin footer navigation">
            {QUICK_LINKS.map((item) => (
              <Link key={item.to} to={item.to} className="af-link">
                {item.label}
              </Link>
            ))}
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="af-link af-link--store"
            >
              <span>Storefront</span>
              <ExternalLink size={12} />
            </a>
          </nav>
        </div>

        {/* BOTTOM BAR: Copyright + Status + Back to Top */}
        <div className="af-bottom">
          <p className="af-copy">
            © <strong>{year}</strong> RAJBHOG · Nokha, Sasaram, Bihar ·{" "}
            <span title={APP_BUILD_TITLE}>{APP_VERSION_FULL}</span>
          </p>

          <div className="af-meta">
            <span className="af-status">
              <i className="af-status-dot" aria-hidden="true" />
              <ShieldCheck size={13} />
              <span>Admin Session Active</span>
            </span>

            <button
              type="button"
              className="af-top-btn"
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
