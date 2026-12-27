import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Compass, Home, MessageCircle, ShoppingBag } from "lucide-react";
import Navbar from "../components/Navbar";
import { APP_VERSION } from "../config/release";
import "../styles/NotFound.css";

const QUICK_AISLES = [
  { label: "Edible Oils & Ghee", slug: "edible-oils-ghee" },
  { label: "Staples & Grains", slug: "staples-grains" },
  { label: "Spices & Masalas", slug: "spices-masalas" },
  { label: "Pulses & Dals", slug: "pulses-dals" },
];

export default function NotFound() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Page Not Found (404) — RAJBHOG";

    let robotsMeta = document.querySelector('meta[name="robots"]');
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
        <section className="rb404-card" aria-labelledby="rb404-heading">
          <div className="rb404-badge">
            <Compass size={14} aria-hidden="true" />
            <span>Error 404 · Page Not Found</span>
          </div>

          <div className="rb404-code" aria-hidden="true">
            404
          </div>

          <h1 id="rb404-heading" className="rb404-title">
            We couldn&rsquo;t find that <em>aisle</em>
          </h1>

          <p className="rb404-desc">
            The page you&rsquo;re looking for may have moved or the link might be
            outdated. Let&rsquo;s get you back to fresh daily essentials.
          </p>

          <div className="rb404-path" aria-label="Requested URL path">
            <code>{location.pathname}</code>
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

          <div className="rb404-aisles">
            <p className="rb404-aisles-label">
              <ShoppingBag size={14} aria-hidden="true" />
              <span>Popular Grocery Aisles</span>
            </p>
            <div className="rb404-aisles-list">
              {QUICK_AISLES.map((aisle) => (
                <Link
                  key={aisle.slug}
                  to={`/products/${aisle.slug}`}
                  className="rb404-aisle-chip"
                >
                  {aisle.label}
                </Link>
              ))}
            </div>
          </div>

          <p className="rb404-meta">
            RAJBHOG Stores · Nokha, Sasaram · {APP_VERSION}
          </p>
        </section>
      </main>
    </div>
  );
}
