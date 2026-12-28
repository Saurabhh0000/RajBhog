import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Headphones,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { getMyContacts } from "../api/public/contactApi";
import PageLoader from "../components/PageLoader";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import "../styles/UserPortal.css";

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "OPEN", label: "Open" },
  { key: "IN_PROGRESS", label: "In Progress" },
  { key: "RESOLVED", label: "Resolved" },
  { key: "CLOSED", label: "Closed" },
];

function badgeTone(status = "") {
  if (status === "RESOLVED") return "green";
  if (status === "IN_PROGRESS") return "sky";
  if (status === "OPEN") return "amber";
  return "slate";
}

function fmtDate(str) {
  if (!str) return "—";
  return new Date(str).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function MyContacts() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    let active = true;
    getMyContacts()
      .then((res) => {
        if (active) setContacts(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load support tickets");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return contacts.filter((c) => {
      const matchFilter = filter === "ALL" || c.status === filter;
      const matchSearch =
        !q ||
        (c.subject || "").toLowerCase().includes(q) ||
        (c.message || "").toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [contacts, filter, debouncedSearch]);

  const pagination = usePagination(filtered, 6);

  const counts = {
    ALL: contacts.length,
    OPEN: contacts.filter((c) => c.status === "OPEN").length,
    IN_PROGRESS: contacts.filter((c) => c.status === "IN_PROGRESS").length,
    RESOLVED: contacts.filter((c) => c.status === "RESOLVED").length,
    CLOSED: contacts.filter((c) => c.status === "CLOSED").length,
  };

  if (loading) {
    return (
      <div className="rup-page">
        <PageLoader message="Loading your support tickets…" />
      </div>
    );
  }

  return (
    <div className="rup-page">
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Sparkles size={11} /> Support History
          </span>
          <h1 className="rup-title">
            My <em>Tickets</em>
          </h1>
          <p className="rup-sub">
            Track responses and status updates for every inquiry sent to
            RAJBHOG support.
          </p>
        </div>

        <div className="rup-hero-actions">
          <button
            type="button"
            className="rup-btn-gold"
            onClick={() => navigate("/user/support")}
          >
            <Headphones size={15} />
            <span>New Support Request</span>
          </button>
        </div>
      </section>

      <section className="rup-stats is-5">
        {[
          { label: "Total", val: counts.ALL, tone: "maroon", Icon: MessageSquare },
          { label: "Open", val: counts.OPEN, tone: "amber", Icon: AlertCircle },
          { label: "In Progress", val: counts.IN_PROGRESS, tone: "sky", Icon: Clock },
          { label: "Resolved", val: counts.RESOLVED, tone: "green", Icon: CheckCircle2 },
          { label: "Closed", val: counts.CLOSED, tone: "slate", Icon: XCircle },
        ].map((item) => {
          const Icon = item.Icon;
          return (
            <div className="rup-stat" key={item.label}>
              <span className={`rup-stat-ico tone-${item.tone}`}>
                <Icon size={18} />
              </span>
              <div className="rup-stat-body">
                <span className="rup-stat-label">{item.label}</span>
                <strong className="rup-stat-value">{item.val}</strong>
              </div>
            </div>
          );
        })}
      </section>

      <section className="rup-toolbar">
        <div className="rup-search">
          <Search size={15} className="rup-search-ico" />
          <input
            type="text"
            placeholder="Search subject or message…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="rup-search-clear"
              onClick={() => setSearch("")}
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="rup-pills">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`rup-pill ${filter === f.key ? "is-active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              <span>{f.label}</span>
              <span className="rup-pill-count">{counts[f.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Headphones}
          eyebrow={contacts.length ? "No Matches" : "Support Desk"}
          title={contacts.length ? "No matching support tickets" : "No support tickets yet"}
          description={
            contacts.length
              ? "No tickets match your current search or status filter."
              : "Need help with an order, refund, or delivery? Send us a message and track our replies right here."
          }
          primaryAction={
            contacts.length
              ? {
                  label: "Clear Filters",
                  onClick: () => {
                    setFilter("ALL");
                    setSearch("");
                  },
                }
              : {
                  label: "Contact Support",
                  onClick: () => navigate("/user/support"),
                }
          }
          secondaryAction={
            contacts.length
              ? {
                  label: "New Support Ticket",
                  onClick: () => navigate("/user/support"),
                }
              : undefined
          }
        />
      ) : (
        <div className="rup-grid">
          {pagination.paginatedItems.map((c) => (
            <article key={c.id} className="rup-card">
              <div className="rup-card-head">
                <span
                  style={{
                    fontFamily: "ui-monospace, monospace",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#766267",
                  }}
                >
                  #{c.id}
                </span>
                <span className={`rup-badge tone-${badgeTone(c.status)}`}>
                  {String(c.status || "").replace("_", " ")}
                </span>
              </div>

              <div>
                <strong style={{ fontSize: "0.94rem", color: "#1e0d12" }}>
                  {c.subject}
                </strong>
                <p
                  style={{
                    fontSize: "0.82rem",
                    color: "#5a494e",
                    marginTop: 5,
                    lineHeight: 1.5,
                  }}
                >
                  {c.message}
                </p>
              </div>

              {c.resolutionMessage && (
                <div className="rup-resolution">
                  <strong
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      marginBottom: 2,
                    }}
                  >
                    <ShieldCheck size={13} /> Support Reply
                  </strong>
                  <div>{c.resolutionMessage}</div>
                </div>
              )}

              <div className="rup-card-foot" style={{ justifyContent: "space-between" }}>
                <small
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    color: "#766267",
                    fontSize: 11,
                  }}
                >
                  <Calendar size={11} /> {fmtDate(c.createdAt)}
                </small>
              </div>
            </article>
          ))}
        </div>
      )}

      <Pagination
        page={pagination.page}
        pageSize={pagination.pageSize}
        totalItems={pagination.totalItems}
        totalPages={pagination.totalPages}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
        label="enquiries"
      />
    </div>
  );
}
