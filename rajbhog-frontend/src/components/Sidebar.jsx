import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/Sidebar.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faChartLine,
  faBox,
  faXmark,
  faShoppingCart,
  faGear,
  faEnvelope,
  faStar,
  faTicket,
  faCreditCard,
  faHome,
  faRightFromBracket,
  faLayerGroup,
  faHeadset,
  faWallet,
} from "@fortawesome/free-solid-svg-icons";
import toast from "react-hot-toast";

const ADMIN_ITEMS = [
  { icon: faChartLine, label: "Dashboard", path: "/admin/dashboard" },
  { icon: faLayerGroup, label: "Categories", path: "/admin/categories" },
  { icon: faBox, label: "Products", path: "/admin/products" },
  { icon: faShoppingCart, label: "Orders", path: "/admin/orders" },
  { icon: faCreditCard, label: "Payments", path: "/admin/payments" },
  { icon: faTicket, label: "Coupons", path: "/admin/coupons" },
  { icon: faStar, label: "Reviews", path: "/admin/reviews" },
  { icon: faEnvelope, label: "Contacts", path: "/admin/contacts" },
  { icon: faGear, label: "Settings", path: "/admin/settings" },
];

const CUSTOMER_ITEMS = [
  { icon: faHome, label: "Dashboard", path: "/user/dashboard" },
  {
    icon: faLayerGroup,
    label: "Categories",
    path: "/user/categories",
    matchPrefixes: ["/user/category/", "/user/product/"],
  },
  {
    icon: faShoppingCart,
    label: "My Cart",
    path: "/user/cart",
    matchPrefixes: ["/user/checkout"],
  },
  { icon: faBox, label: "My Orders", path: "/user/orders" },
  { icon: faWallet, label: "Wallet", path: "/user/wallet" },
  { icon: faTicket, label: "My Contacts", path: "/user/my-contacts" },
  { icon: faHeadset, label: "Support", path: "/user/support" },
  { icon: faGear, label: "Settings", path: "/user/settings" },
];

export default function Sidebar({ expanded, setExpanded }) {
  const ref = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const role = localStorage.getItem("role");

  const items =
    role === "ADMIN"
      ? ADMIN_ITEMS
      : role === "CUSTOMER"
        ? CUSTOMER_ITEMS
        : [];

  /* Click outside (desktop) */
  useEffect(() => {
    const handler = (e) => {
      if (
        expanded &&
        window.innerWidth > 768 &&
        ref.current &&
        !ref.current.contains(e.target)
      ) {
        setExpanded(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [expanded, setExpanded]);

  /* Escape key closes sidebar */
  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expanded, setExpanded]);

  /* Lock body scroll while mobile drawer is open */
  useEffect(() => {
    if (!expanded || window.innerWidth > 768) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [expanded]);

  const logout = () => {
    localStorage.clear();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  const go = (path) => {
    navigate(path);
    if (window.innerWidth <= 768) {
      setExpanded(false);
    }
  };

  const isActive = (item) => {
    const current = location.pathname;
    if (current === item.path || current.startsWith(`${item.path}/`)) {
      return true;
    }
    if (item.matchPrefixes) {
      return item.matchPrefixes.some((prefix) => current.startsWith(prefix));
    }
    return false;
  };

  const handleBrandClick = () => {
    if (role === "ADMIN") go("/admin/dashboard");
    else if (role === "CUSTOMER") go("/user/dashboard");
    else go("/");
  };

  return (
    <>
      {/* OVERLAY (MOBILE ONLY) */}
      <div
        className={`sidebar-overlay ${expanded ? "show" : ""}`}
        onClick={() => setExpanded(false)}
        aria-hidden="true"
      />

      <aside
        ref={ref}
        className={`sidebar ${expanded ? "expanded" : "collapsed"}`}
        aria-label={role === "ADMIN" ? "Admin navigation" : "User navigation"}
      >
        {/* HEADER */}
        <div className="sidebar-header">
          {!expanded ? (
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setExpanded(true)}
              aria-label="Expand sidebar"
              title="Expand menu"
            >
              <FontAwesomeIcon icon={faBars} />
            </button>
          ) : (
            <>
              <button
                type="button"
                className="sidebar-brand-btn"
                onClick={handleBrandClick}
                aria-label="RAJBHOG Dashboard"
              >
                <span className="sidebar-brand">
                  <span className="sidebar-word-raj">RAJ</span>
                  <span className="sidebar-word-bhog">BHOG</span>
                </span>
                <span className="sidebar-role-label">
                  {role === "ADMIN" ? "Admin Console" : "Member Account"}
                </span>
              </button>

              <button
                type="button"
                className="sidebar-close"
                onClick={() => setExpanded(false)}
                aria-label="Collapse sidebar"
                title="Close menu"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </>
          )}
        </div>

        {/* MENU */}
        <nav className="sidebar-menu" aria-label="Sidebar menu">
          {items.map((item) => (
            <Item
              key={item.path}
              icon={item.icon}
              label={item.label}
              expanded={expanded}
              active={isActive(item)}
              onClick={() => go(item.path)}
            />
          ))}
        </nav>

        {/* FOOTER */}
        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-logout"
            onClick={logout}
            title={!expanded ? "Logout" : undefined}
            aria-label="Logout"
          >
            <span className="sidebar-item-icon">
              <FontAwesomeIcon icon={faRightFromBracket} />
            </span>
            {expanded && <span className="sidebar-item-text">Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

function Item({ icon, label, expanded, active, onClick }) {
  return (
    <button
      type="button"
      className={`sidebar-item ${active ? "is-active" : ""}`}
      title={!expanded ? label : undefined}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
    >
      <span className="sidebar-item-icon">
        <FontAwesomeIcon icon={icon} />
      </span>
      {expanded && <span className="sidebar-item-text">{label}</span>}
    </button>
  );
}
