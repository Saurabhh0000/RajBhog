import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { mapAdminLink } from "../routes/adminPath";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CreditCard,
  MessageSquare,
  Package,
  RotateCcw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeNotificationsStream,
} from "../api/notificationApi";
import { emitLiveUpdate } from "../hooks/useLiveUpdates";
import { forceLogoutDeactivated } from "../utils/forceLogout";
import "../styles/NotificationBell.css";

function getMeta(type = "") {
  if (type === "ORDER_PLACED" || type === "ORDER_STATUS") {
    return { Icon: Package, tone: "maroon" };
  }
  if (type === "PAYMENT_UPDATED") {
    return { Icon: CreditCard, tone: "green" };
  }
  if (type === "RETURN_REQUESTED") {
    return { Icon: RotateCcw, tone: "amber" };
  }
  if (type === "LOW_STOCK") {
    return { Icon: AlertTriangle, tone: "rose" };
  }
  if (type === "REVIEW_SUBMITTED") {
    return { Icon: Star, tone: "gold" };
  }
  if (type === "CONTACT_SUBMITTED" || type === "CONTACT_RESOLVED") {
    return { Icon: MessageSquare, tone: "sky" };
  }
  return { Icon: Bell, tone: "maroon" };
}

function parseServerDate(iso) {
  if (!iso) return null;
  if (typeof iso !== "string") {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(iso.trim());
  const normalized = hasZone ? iso.trim() : `${iso.trim()}Z`;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatTimeAgo(iso) {
  const date = parseServerDate(iso);
  if (!date) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const wrapRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("all");
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveStatus, setLiveStatus] = useState("connecting");

  /* Load initial notifications & open real-time SSE stream */
  useEffect(() => {
    if (!token) return;
    let active = true;

    fetchNotifications(30)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setItems(list);
        setUnreadCount(list.filter((n) => !n.read).length);
      })
      .catch(() => {
        // Silently ignore initial fetch error; SSE will sync on connect
      });

    const unsubscribe = subscribeNotificationsStream({
      token,
      onStatusChange: (status) => {
        if (active) setLiveStatus(status);
      },
      onConnected: (payload) => {
        if (!active) return;
        if (typeof payload?.unreadCount === "number") {
          setUnreadCount(payload.unreadCount);
        }
      },
      onUnreadCount: (payload) => {
        if (!active) return;
        if (typeof payload?.unreadCount === "number") {
          setUnreadCount(payload.unreadCount);
        }
      },
      onNotification: (payload) => {
        if (!active || !payload?.notification) return;
        const incoming = payload.notification;
        setItems((prev) => {
          if (prev.some((n) => n.id === incoming.id)) return prev;
          return [incoming, ...prev].slice(0, 50);
        });
        if (typeof payload.unreadCount === "number") {
          setUnreadCount(payload.unreadCount);
        } else {
          setUnreadCount((c) => c + 1);
        }
        toast(incoming.title, { icon: "🔔", duration: 4000 });
        emitLiveUpdate({
          type: incoming.type,
          link: incoming.link,
          notification: incoming,
          source: "notification",
        });
      },
      onLiveSync: (payload) => {
        if (!active || !payload) return;
        emitLiveUpdate({ ...payload, source: "sync" });
      },
      onAccountDeactivated: (payload) => {
        forceLogoutDeactivated(payload?.message);
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [token]);

  /* Close on outside click or Escape */
  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  const visibleItems = useMemo(
    () => (tab === "unread" ? items.filter((n) => !n.read) : items),
    [items, tab],
  );

  const handleOpenItem = async (n) => {
    if (!n.read) {
      try {
        await markNotificationRead(n.id);
        setItems((prev) =>
          prev.map((item) =>
            item.id === n.id ? { ...item, read: true } : item,
          ),
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore transient mark-read error
      }
    }
    setOpen(false);
    if (n.link) {
      navigate(mapAdminLink(n.link));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch {
      toast.error("Failed to mark notifications read");
    }
  };

  const handleDelete = async (e, id, wasUnread) => {
    e.stopPropagation();
    try {
      await deleteNotification(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      toast.error("Could not remove notification");
    }
  };

  return (
    <div className="rnb-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`rnb-trigger ${open ? "is-open" : ""}`}
        onClick={() => setOpen((p) => !p)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={open}
        title="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="rnb-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="rnb-panel" role="dialog" aria-label="Notifications">
          <div className="rnb-head">
            <div className="rnb-head-title">
              <strong>Notifications</strong>
              <span
                className={`rnb-status ${
                  liveStatus === "connected" ? "is-live" : ""
                }`}
              >
                {liveStatus === "connected" ? "Live" : "Syncing"}
              </span>
            </div>

            <div className="rnb-head-actions">
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="rnb-mark-all"
                  onClick={handleMarkAllRead}
                >
                  <CheckCheck size={13} />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                className="rnb-close"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="rnb-tabs">
            <button
              type="button"
              className={`rnb-tab ${tab === "all" ? "is-active" : ""}`}
              onClick={() => setTab("all")}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              className={`rnb-tab ${tab === "unread" ? "is-active" : ""}`}
              onClick={() => setTab("unread")}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <div className="rnb-list">
            {visibleItems.length === 0 ? (
              <div className="rnb-empty">
                <span className="rnb-empty-ico">
                  <Bell size={22} />
                </span>
                <p>
                  {tab === "unread"
                    ? "You're all caught up! No unread notifications."
                    : "No notifications yet. Order, payment, and delivery alerts will appear here."}
                </p>
                {tab === "unread" && items.length > 0 && (
                  <button
                    type="button"
                    className="rnb-clear-btn"
                    style={{ marginTop: 8 }}
                    onClick={() => setTab("all")}
                  >
                    View All Notifications
                  </button>
                )}
              </div>
            ) : (
              visibleItems.map((n) => {
                const { Icon, tone } = getMeta(n.type);
                return (
                  <div
                    key={n.id}
                    role="button"
                    tabIndex={0}
                    className={`rnb-item ${!n.read ? "is-unread" : ""}`}
                    onClick={() => handleOpenItem(n)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleOpenItem(n);
                    }}
                  >
                    <span className={`rnb-ico tone-${tone}`}>
                      <Icon size={15} />
                    </span>
                    <div className="rnb-content">
                      <div className="rnb-row-top">
                        <strong>{n.title}</strong>
                        <small>{formatTimeAgo(n.createdAt)}</small>
                      </div>
                      <p>{n.message}</p>
                    </div>
                    <button
                      type="button"
                      className="rnb-del"
                      title="Dismiss"
                      aria-label="Dismiss notification"
                      onClick={(e) => handleDelete(e, n.id, !n.read)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
