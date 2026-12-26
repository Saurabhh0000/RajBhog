import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { adminRoute } from "../routes/adminPath";
import { clearAuthSession } from "../utils/forceLogout";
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
  faTruckFast,
  faClockRotateLeft,
  faIndianRupeeSign,
  faCalendarCheck,
  faChevronDown,
} from "@fortawesome/free-solid-svg-icons";
import toast from "react-hot-toast";

const ADMIN_ITEMS = [
  {
    icon: faChartLine,
    label: "Dashboard",
    shortLabel: "Dashboard",
    path: adminRoute("dashboard"),
  },
  {
    icon: faLayerGroup,
    label: "Categories",
    shortLabel: "Categories",
    path: adminRoute("categories"),
  },
  {
    icon: faBox,
    label: "Products",
    shortLabel: "Products",
    path: adminRoute("products"),
  },
  {
    icon: faShoppingCart,
    label: "Orders",
    shortLabel: "Orders",
    path: adminRoute("orders"),
  },
  {
    icon: faCreditCard,
    label: "Payments",
    shortLabel: "Payments",
    path: adminRoute("payments"),
  },
  {
    icon: faTicket,
    label: "Coupons",
    shortLabel: "Coupons",
    path: adminRoute("coupons"),
  },
  {
    icon: faEnvelope,
    label: "Campaigns",
    shortLabel: "Campaigns",
    path: adminRoute("campaigns"),
    children: [
      { label: "Campaigns & Win-Back", path: adminRoute("campaigns"), exact: true },
      { label: "Website Visitors & Leads", path: adminRoute("campaigns/visitors") },
    ],
  },
  {
    icon: faStar,
    label: "Review & Rating",
    shortLabel: "Reviews",
    path: adminRoute("reviews"),
    children: [
      { label: "Product Reviews", path: adminRoute("reviews"), exact: true },
      { label: "RAJBHOG Brand Reviews", path: adminRoute("reviews/brand") },
    ],
  },
  {
    icon: faEnvelope,
    label: "Contacts",
    shortLabel: "Contacts",
    path: adminRoute("contacts"),
  },
  {
    icon: faTruckFast,
    label: "Delivery Boys",
    shortLabel: "Riders",
    path: adminRoute("delivery-boys"),
    children: [
      { label: "All Riders", path: adminRoute("delivery-boys"), exact: true },
      { label: "Attendance", path: adminRoute("delivery-boys/attendance") },
      { label: "Salary & Payouts", path: adminRoute("delivery-boys/payouts") },
    ],
  },
  {
    icon: faGear,
    label: "Settings",
    shortLabel: "Settings",
    path: adminRoute("settings"),
  },
];

const DELIVERY_BOY_ITEMS = [
  {
    icon: faChartLine,
    label: "Dashboard",
    shortLabel: "Dashboard",
    path: "/delivery/dashboard",
  },
  {
    icon: faTruckFast,
    label: "Deliveries",
    shortLabel: "Deliveries",
    path: "/delivery/deliveries",
  },
  {
    icon: faBox,
    label: "Return Pickups",
    shortLabel: "Pickups",
    path: "/delivery/pickups",
  },
  {
    icon: faClockRotateLeft,
    label: "Completed",
    shortLabel: "History",
    path: "/delivery/history",
  },
  {
    icon: faCalendarCheck,
    label: "Attendance",
    shortLabel: "Attendance",
    path: "/delivery/attendance",
  },
  {
    icon: faIndianRupeeSign,
    label: "Earnings & Salary",
    shortLabel: "Earnings",
    path: "/delivery/earnings",
  },
  {
    icon: faGear,
    label: "Settings",
    shortLabel: "Settings",
    path: "/delivery/settings",
  },
];

const CUSTOMER_ITEMS = [
  {
    icon: faHome,
    label: "Dashboard",
    shortLabel: "Home",
    path: "/user/dashboard",
  },
  {
    icon: faLayerGroup,
    label: "Categories",
    shortLabel: "Categories",
    path: "/user/categories",
    matchPrefixes: ["/user/category/", "/user/product/"],
  },
  {
    icon: faShoppingCart,
    label: "My Cart",
    shortLabel: "Cart",
    path: "/user/cart",
    matchPrefixes: ["/user/checkout"],
  },
  {
    icon: faBox,
    label: "My Orders",
    shortLabel: "Orders",
    path: "/user/orders",
  },
  {
    icon: faWallet,
    label: "Wallet",
    shortLabel: "Wallet",
    path: "/user/wallet",
  },
  {
    icon: faTicket,
    label: "My Contacts",
    shortLabel: "Contacts",
    path: "/user/my-contacts",
  },
  {
    icon: faHeadset,
    label: "Support",
    shortLabel: "Support",
    path: "/user/support",
  },
  {
    icon: faGear,
    label: "Settings",
    shortLabel: "Settings",
    path: "/user/settings",
  },
];

export default function Sidebar({ expanded, setExpanded }) {
  const ref = useRef(null);
  const leaveTimerRef = useRef(null);
  const suppressHoverRef = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const role = localStorage.getItem("role");
  const [openGroups, setOpenGroups] = useState(() => ({
    [adminRoute("delivery-boys")]: location.pathname.startsWith(adminRoute("delivery-boys")),
  }));

  const toggleGroup = (path) => {
    setOpenGroups((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const items =
    role === "ADMIN"
      ? ADMIN_ITEMS
      : role === "CUSTOMER"
        ? CUSTOMER_ITEMS
        : role === "DELIVERY_BOY"
          ? DELIVERY_BOY_ITEMS
          : [];

  /* Clear pending hover timers on unmount */
  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) {
        clearTimeout(leaveTimerRef.current);
      }
    };
  }, []);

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

  /* Hover expand / leave collapse (desktop only) */
  const handleMouseEnter = () => {
    if (window.innerWidth <= 768) return;
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    if (!suppressHoverRef.current) {
      setExpanded(true);
    }
  };

  const handleMouseLeave = () => {
    if (window.innerWidth <= 768) return;
    suppressHoverRef.current = false;
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
    }
    leaveTimerRef.current = setTimeout(() => {
      setExpanded(false);
      leaveTimerRef.current = null;
    }, 120);
  };

  const handleManualClose = () => {
    if (window.innerWidth > 768) {
      suppressHoverRef.current = true;
    }
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setExpanded(false);
  };

  const handleManualOpen = () => {
    suppressHoverRef.current = false;
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setExpanded(true);
  };

  const logout = () => {
    clearAuthSession();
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
    if (role === "ADMIN") go(adminRoute("dashboard"));
    else if (role === "DELIVERY_BOY") go("/delivery/dashboard");
    else if (role === "CUSTOMER") go("/user/dashboard");
    else go("/");
  };

  return (
    <>
      {/* OVERLAY (MOBILE ONLY) */}
      <div
        className={`sidebar-overlay ${expanded ? "show" : ""}`}
        onClick={handleManualClose}
        aria-hidden="true"
      />

      <aside
        ref={ref}
        className={`sidebar ${expanded ? "expanded" : "collapsed"}`}
        aria-label={role === "ADMIN" ? "Admin navigation" : "User navigation"}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* HEADER */}
        <div className="sidebar-header">
          {!expanded ? (
            <button
              type="button"
              className="sidebar-toggle"
              onClick={handleManualOpen}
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
                  {role === "ADMIN"
                    ? "Admin Console"
                    : role === "DELIVERY_BOY"
                      ? "Rider Portal"
                      : "Member Account"}
                </span>
              </button>

              <button
                type="button"
                className="sidebar-close"
                onClick={handleManualClose}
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
          {items.map((item) => {
            if (Array.isArray(item.children) && item.children.length > 0) {
              const parentActive = location.pathname.startsWith(item.path);
              const groupOpen = Boolean(openGroups[item.path]) || (expanded && parentActive);
              return (
                <div key={item.path} className="sidebar-group">
                  <button
                    type="button"
                    className={`sidebar-item ${parentActive ? "is-active" : ""}`}
                    title={!expanded ? item.label : undefined}
                    aria-expanded={expanded ? groupOpen : undefined}
                    onClick={() => {
                      if (!expanded) {
                        go(item.path);
                      } else {
                        toggleGroup(item.path);
                      }
                    }}
                  >
                    <span className="sidebar-item-icon">
                      <FontAwesomeIcon icon={item.icon} />
                    </span>
                    <span className="sidebar-item-text">
                      {expanded ? item.label : item.shortLabel || item.label}
                    </span>
                    {expanded && (
                      <FontAwesomeIcon
                        icon={faChevronDown}
                        className={`sidebar-caret ${groupOpen ? "is-open" : ""}`}
                      />
                    )}
                  </button>

                  {expanded && groupOpen && (
                    <div className="sidebar-submenu">
                      {item.children.map((sub) => {
                        const subActive = sub.exact
                          ? location.pathname === sub.path
                          : location.pathname.startsWith(sub.path);
                        return (
                          <button
                            key={sub.path}
                            type="button"
                            className={`sidebar-subitem ${subActive ? "is-active" : ""}`}
                            onClick={() => go(sub.path)}
                          >
                            <span className="sidebar-subdot" aria-hidden="true" />
                            <span>{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <Item
                key={item.path}
                icon={item.icon}
                label={item.label}
                shortLabel={item.shortLabel}
                expanded={expanded}
                active={isActive(item)}
                onClick={() => go(item.path)}
              />
            );
          })}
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
            <span className="sidebar-item-text">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

function Item({ icon, label, shortLabel, expanded, active, onClick }) {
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
      <span className="sidebar-item-text">
        {expanded ? label : shortLabel || label}
      </span>
    </button>
  );
}
