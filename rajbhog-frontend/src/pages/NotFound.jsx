import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Home,
  MessageCircle,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import Navbar from "../components/Navbar";
import { APP_VERSION } from "../config/release";
import "../styles/NotFound.css";

const QUICK_AISLES = [
  { label: "Edible Oils & Ghee", desc: "Cold-pressed & pure desi ghee", slug: "edible-oils-ghee" },
  { label: "Staples & Grains", desc: "Atta, basmati rice & flours", slug: "staples-grains" },
  { label: "Spices & Masalas", desc: "Whole & ground aromatic spices", slug: "spices-masalas" },
  { label: "Pulses & Dals", desc: "Clean, unpolished everyday dals", slug: "pulses-dals" },
];

export default function NotFound() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Page Not Found (404) — RAJBHOG";

    const robotsMeta = document.querySelector('meta[name="robots"]');
    const prevRobots = robotsMeta?.getAttribute("content");
    if (robotsMeta) {
      robotsMeta.setAttribute("content", "noindex, nofollow");
    }

    return () => {
      document.title = prevTitle;
      if (robotsMeta && prevRobots) {
        robotsMeta.setAttribute("content", prevRobots);
      }
    };
  }, []);

  return (
    <div className="rb404-page">
      <Navbar />

      <main id="main-content" className="rb404-main">
        <div className="rb404-shell">
          {/* Left Editorial Action Panel */}
          <section className="rb404-left" aria-labelledby="rb404-heading">
            <div className="rb404-badge">
              <Compass size={14} aria-hidden="true" />
              <span>Error 404 · Page Not Found</span>
            </div>

            <h1 id="rb404-heading" className="rb404-title">
              We couldn&rsquo;t find that <em>aisle</em>
            </h1>

            <p className="rb404-desc">
              The link you followed may have moved or is no longer stocked. Jump
              back to the store or pick a fresh grocery aisle on the right.
            </p>

            <div className="rb404-path-wrap">
              <span className="rb404-path-label">Requested route</span>
              <code className="rb404-path-code">{location.pathname}</code>
            </div>

            <div className="rb404-actions">
              <Link to="/" className="rb404-btn rb404-btn--primary">
                <Home size={16} aria-hidden="true" />
                <span>Back to Home</span>
              </Link>
              <button
                type="button"
                className="rb404-btn rb404-btn--secondary"
                onClick={() => navigate(-1)}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Go Back</span>
              </button>
              <Link to="/contact" className="rb404-btn rb404-btn--ghost">
                <MessageCircle size={16} aria-hidden="true" />
                <span>Contact Support</span>
              </Link>
            </div>

            <div className="rb404-foot-note">
              <span>RAJBHOG Stores · Nokha &amp; Sasaram</span>
              <span>App {APP_VERSION}</span>
            </div>
          </section>

          {/* Right Full-Height Brand & Quick-Aisle Showcase */}
          <aside className="rb404-right" aria-label="Quick navigation aisles">
            <span className="rb404-watermark" aria-hidden="true">
              404
            </span>

            <div className="rb404-panel">
              <div className="rb404-panel-head">
                <div className="rb404-panel-kicker">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>Shop Fresh Instead</span>
                </div>
                <div className="rb404-num-display">404</div>
                <p className="rb404-panel-sub">
                  Explore our most popular neighbourhood kirana categories,
                  delivered within 10 km from 7:00 AM to 9:30 PM.
                </p>
              </div>

              <div className="rb404-aisle-grid">
                {QUICK_AISLES.map((aisle) => (
                  <Link
                    key={aisle.slug}
                    to={`/products/${aisle.slug}`}
                    className="rb404-aisle-card"
                  >
                    <span className="rb404-aisle-ico" aria-hidden="true">
                      <ShoppingBag size={16} />
                    </span>
                    <div className="rb404-aisle-copy">
                      <strong>{aisle.label}</strong>
                      <span>{aisle.desc}</span>
                    </div>
                    <ArrowRight size={15} className="rb404-aisle-arrow" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
