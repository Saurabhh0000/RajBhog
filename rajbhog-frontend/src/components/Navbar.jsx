import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { adminRoute } from "../routes/adminPath";
import toast from "react-hot-toast";
import {
  ArrowRight,
  ChevronRight,
  Home as HomeIcon,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  PhoneCall,
  Store,
  UserCircle2,
  X,
} from "lucide-react";
import NotificationBell from "./NotificationBell";
import CustomerLocationPicker from "./CustomerLocationPicker";
import MaintenanceBanner from "./MaintenanceBanner";
import { clearAuthSession } from "../utils/forceLogout";
import ServiceHoursBanner from "./ServiceHoursBanner";
import PromoBannerBar from "./PromoBannerBar";
import "../styles/Navbar.css";

const QUICK_CATEGORIES = [
  { label: "Edible Oils & Ghee", slug: "edible-oils-ghee" },
  { label: "Staples & Grains", slug: "staples-grains" },
  { label: "Spices & Masalas", slug: "spices-masalas" },
];

export default function Navbar({
  expanded,
  setExpanded,
  profile,
  loadingProfile,
  onToggleDuty,
  dutyBusy,
}) {
  const role = localStorage.getItem("role");
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpenPath, setMenuOpenPath] = useState(null);
  const mobileMenuOpen = menuOpenPath === location.pathname;
  const bannerStackRef = useRef(null);

  useEffect(() => {
    const el = bannerStackRef.current;
    if (!el) return undefined;
    const syncHeight = () => {
      document.documentElement.style.setProperty(
        "--rb-banner-h",
        `${el.offsetHeight}px`,
      );
    };
    syncHeight();
    const ro = new ResizeObserver(syncHeight);
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.setProperty("--rb-banner-h", "0px");
    };
  }, []);

  const setMobileMenuOpen = (open) => {
    setMenuOpenPath(open ? location.pathname : null);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Close drawer on Escape */
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpenPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const logout = () => {
    clearAuthSession();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  const handleBrandClick = () => {
    setMobileMenuOpen(false);
    if (!role) return navigate("/");
    if (role === "ADMIN") return navigate(adminRoute("dashboard"));
    if (role === "DELIVERY_BOY") return navigate("/delivery/dashboard");
    if (role === "CUSTOMER") return navigate("/user/dashboard");
    navigate("/");
  };

  const handleCategoriesClick = () => {
    setMobileMenuOpen(false);
    if (location.pathname === "/") {
      document
        .getElementById("categories")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      navigate("/");
      setTimeout(() => {
        document
          .getElementById("categories")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
  };

  const goTo = (path) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  const isHome = location.pathname === "/";
  const isContact = location.pathname === "/contact";

  return (
    <>
      <header
        className={`rb-navbar ${role ? "with-sidebar" : "full"} ${
          role && expanded ? "is-expanded" : ""
        } ${scrolled ? "rb-navbar--scrolled" : ""}`}
      >
        <div className="rb-navbar-inner">
          {/* LEFT: Logged-in hamburger + Premium Wordmark */}
          <div className="rb-navbar-left">
            {role && (
              <button
                type="button"
                className="rb-mobile-menu-btn"
                onClick={() => setExpanded(true)}
                aria-label="Open menu"
              >
                <Menu size={20} />
              </button>
            )}

            <button
              type="button"
              className={`rb-brand-btn ${
                role && expanded ? "rb-brand-btn--hide-desktop" : ""
              }`}
              onClick={handleBrandClick}
              aria-label="RAJBHOG Home"
            >
              <img
                src="/rajbhog-brand-logo.png"
                alt=""
                width={48}
                height={48}
                className="rb-brand-logo"
                aria-hidden="true"
              />
              <span className="rb-brand-text">
                <span className="rb-brand-word">
                  <span className="rb-word-raj">RAJ</span>
                  <span className="rb-word-bhog">BHOG</span>
                </span>
                <span className="rb-brand-tagline">
                  जो भी खाए, दोस्त बन जाए
                </span>
              </span>
            </button>
          </div>

          {/* CENTER — guest desktop nav */}
          {!role && (
            <nav className="rb-guest-nav" aria-label="Main navigation">
              <a
                href="/"
                className={`rb-nav-link ${isHome ? "rb-nav-link--active" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  goTo("/");
                }}
              >
                Home
              </a>
              <a
                href="/#categories"
                className="rb-nav-link"
                onClick={(e) => {
                  e.preventDefault();
                  handleCategoriesClick();
                }}
              >
                Categories
              </a>
              <a
                href="/contact"
                className={`rb-nav-link ${isContact ? "rb-nav-link--active" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  goTo("/contact");
                }}
              >
                Contact Us
              </a>
            </nav>
          )}

          {/* RIGHT */}
          <div className="rb-navbar-right">
            {!role && (
              <div className="rb-guest-actions">
                <button
                  type="button"
                  className="rb-login-btn"
                  onClick={() => goTo("/login")}
                >
                  <LogIn size={14} />
                  <span>Sign In</span>
                </button>

                <button
                  type="button"
                  className="rb-guest-toggle"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                  aria-expanded={mobileMenuOpen}
                >
                  {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
                </button>
              </div>
            )}

            {role && (
              <>
                {role === "CUSTOMER" && (
                  <div className="rb-loc-desktop">
                    <CustomerLocationPicker />
                  </div>
                )}

                {role === "DELIVERY_BOY" && typeof onToggleDuty === "function" && (
                  <button
                    type="button"
                    className={`rb-duty-pill ${
                      profile?.onDuty ? "is-on" : "is-off"
                    }`}
                    onClick={onToggleDuty}
                    disabled={dutyBusy}
                    title={
                      profile?.onDuty
                        ? "You are On Duty (Live GPS active)"
                        : "Tap to go On Duty"
                    }
                  >
                    <span className="rb-duty-dot" aria-hidden="true" />
                    <span>{profile?.onDuty ? "On Duty" : "Offline"}</span>
                  </button>
                )}

                <NotificationBell />

                <div className="rb-profile">
                  <UserCircle2 size={19} className="rb-profile-icon" />
                  <span className="rb-profile-name">
                    {loadingProfile
                      ? "..."
                      : profile?.fullName ||
                        (role === "ADMIN"
                          ? "Administrator"
                          : role === "DELIVERY_BOY"
                            ? "Rider"
                            : "Customer")}
                  </span>
                  <span
                    className={`rb-role-badge ${
                      role === "ADMIN"
                        ? "is-admin"
                        : role === "DELIVERY_BOY"
                          ? "is-rider"
                          : "is-user"
                    }`}
                  >
                    {role === "ADMIN"
                      ? "Admin"
                      : role === "DELIVERY_BOY"
                        ? "Rider"
                        : "Member"}
                  </span>
                </div>

                <button
                  type="button"
                  className="rb-logout-btn"
                  onClick={logout}
                  aria-label="Logout"
                  title="Logout"
                >
                  <LogOut size={18} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <div
        ref={bannerStackRef}
        className={`rb-banner-stack ${role ? "with-sidebar" : "full"} ${
          role && expanded ? "is-expanded" : ""
        }`}
      >
        {role === "CUSTOMER" && (
          <div className="rb-loc-mobile-bar">
            <CustomerLocationPicker />
          </div>
        )}
        <MaintenanceBanner />
        <ServiceHoursBanner />
        <PromoBannerBar />
      </div>

      {/* MOBILE GUEST DRAWER */}
      {!role && (
        <>
          <div
            className={`rb-drawer-backdrop ${
              mobileMenuOpen ? "rb-drawer-backdrop--open" : ""
            }`}
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            className={`rb-drawer ${mobileMenuOpen ? "rb-drawer--open" : ""}`}
            aria-label="Mobile navigation"
            aria-hidden={!mobileMenuOpen}
          >
            <div className="rb-drawer-links">
              <button
                type="button"
                className={`rb-drawer-link ${isHome ? "rb-drawer-link--active" : ""}`}
                onClick={() => goTo("/")}
              >
                <span className="rb-drawer-link-left">
                  <HomeIcon size={17} />
                  <span>Home</span>
                </span>
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                className="rb-drawer-link"
                onClick={handleCategoriesClick}
              >
                <span className="rb-drawer-link-left">
                  <Store size={17} />
                  <span>Shop All Categories</span>
                </span>
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                className={`rb-drawer-link ${
                  isContact ? "rb-drawer-link--active" : ""
                }`}
                onClick={() => goTo("/contact")}
              >
                <span className="rb-drawer-link-left">
                  <PhoneCall size={17} />
                  <span>Contact Us</span>
                </span>
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="rb-drawer-section">
              <p className="rb-drawer-label">Popular Aisles</p>
              <div className="rb-drawer-chips">
                {QUICK_CATEGORIES.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    className="rb-drawer-chip"
                    onClick={() => goTo(`/products/${cat.slug}`)}
                  >
                    <span>{cat.label}</span>
                    <ArrowRight size={13} />
                  </button>
                ))}
              </div>
            </div>

            <div className="rb-drawer-footer">
              <button
                type="button"
                className="rb-drawer-cta"
                onClick={() => goTo("/login")}
              >
                <LogIn size={16} />
                <span>Sign In with OTP</span>
              </button>
              <div className="rb-drawer-meta">
                <span>
                  <MapPin size={12} /> Nokha, Sasaram, Bihar
                </span>
                <a href="mailto:rajbhogstore@gmail.com">
                  <Mail size={12} /> rajbhogstore@gmail.com
                </a>
              </div>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
