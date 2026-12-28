import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Headphones,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import {
  fetchAllContacts,
  updateContactStatus,
} from "../api/admin/adminContactApi";
import AdminSelect from "../components/AdminSelect";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import "../styles/AdminConsole.css";

const CONTACT_STATUS_OPTIONS = [
  { value: "OPEN", label: "Open", dot: "amber" },
  { value: "IN_PROGRESS", label: "In Progress", dot: "sky" },
  { value: "RESOLVED", label: "Resolved", dot: "green" },
  { value: "CLOSED", label: "Closed", dot: "slate" },
];

const STATUS_BADGE = {
  OPEN: { tone: "amber", label: "Open", icon: AlertCircle },
  IN_PROGRESS: { tone: "sky", label: "In Progress", icon: Clock },
  RESOLVED: { tone: "green", label: "Resolved", icon: CheckCircle2 },
  CLOSED: { tone: "slate", label: "Closed", icon: XCircle },
};

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "?";

export default function AdminContacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;
    fetchAllContacts()
      .then((res) => {
        if (active) setContacts(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load contact requests");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshContacts = async () => {
    try {
      setRefreshing(true);
      const res = await fetchAllContacts();
      setContacts(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error("Failed to refresh contacts");
    } finally {
      setRefreshing(false);
    }
  };

  const stats = useMemo(
    () => ({
      total: contacts.length,
      open: contacts.filter((c) => c.status === "OPEN").length,
      progress: contacts.filter((c) => c.status === "IN_PROGRESS").length,
      resolved: contacts.filter((c) => c.status === "RESOLVED").length,
      closed: contacts.filter((c) => c.status === "CLOSED").length,
    }),
    [contacts],
  );

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return contacts.filter((c) => {
      const matchSearch =
        !q ||
        (c.name || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.subject || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q);
      const matchStatus = statusFilter === "ALL" || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [contacts, debouncedSearch, statusFilter]);

  const pagination = usePagination(filtered, 6);

  const handleUpdate = async (c) => {
    const draft = drafts[c.id] || {};
    const nextStatus = draft.status || c.status;
    const message = (draft.message || "").trim();

    if ((nextStatus === "RESOLVED" || nextStatus === "CLOSED") && message.length < 5) {
      toast.error(
        `Please enter a resolution message (at least 5 characters) before marking as ${nextStatus.toLowerCase()}.`,
      );
      return;
    }

    try {
      setBusyId(c.id);
      await updateContactStatus(c.id, {
        status: nextStatus,
        resolutionMessage: message,
      });
      toast.success("Status updated and customer notified");
      setDrafts((prev) => {
        const copy = { ...prev };
        delete copy[c.id];
        return copy;
      });
      await refreshContacts();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update contact status");
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = search.trim().length > 0 || statusFilter !== "ALL";

  return (
    <div className="radx-page">
      <div className="radx-container">
        {/* HERO */}
        <section className="radx-hero">
          <div className="radx-hero-left">
            <span className="radx-eyebrow">
              <Sparkles size={11} /> Customer Support
            </span>
            <h1 className="radx-title">
              Contact <em>Management</em>
            </h1>
            <p className="radx-sub">
              Review customer inquiries, track progress, and send timely
              resolution replies by email.
            </p>
          </div>
          <div className="radx-hero-actions">
            <button
              type="button"
              className="radx-btn-ghost"
              onClick={refreshContacts}
              disabled={refreshing || loading}
            >
              <RefreshCw size={15} className={refreshing ? "radx-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </section>

        {/* STATS */}
        <section className="radx-stats is-5">
          {[
            { key: "ALL", label: "Total", val: stats.total, tone: "maroon", icon: MessageSquare },
            { key: "OPEN", label: "Open", val: stats.open, tone: "amber", icon: AlertCircle },
            { key: "IN_PROGRESS", label: "In Progress", val: stats.progress, tone: "sky", icon: Clock },
            { key: "RESOLVED", label: "Resolved", val: stats.resolved, tone: "green", icon: CheckCircle2 },
            { key: "CLOSED", label: "Closed", val: stats.closed, tone: "slate", icon: XCircle },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`radx-stat ${statusFilter === item.key ? "is-selected" : ""}`}
                onClick={() => setStatusFilter(item.key)}
              >
                <span className={`radx-stat-icon tone-${item.tone}`}>
                  <Icon size={18} />
                </span>
                <span className="radx-stat-body">
                  <span className="radx-stat-label">{item.label}</span>
                  <strong className="radx-stat-value">{item.val}</strong>
                </span>
              </button>
            );
          })}
        </section>

        {/* TOOLBAR */}
        <section className="radx-toolbar">
          <div className="radx-search">
            <Search size={16} className="radx-search-icon" />
            <input
              type="text"
              placeholder="Search name, email, phone or subject…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="radx-search-clear"
                onClick={() => setSearch("")}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="radx-pills">
            {[
              { key: "ALL", label: "All", count: stats.total },
              { key: "OPEN", label: "Open", count: stats.open },
              { key: "IN_PROGRESS", label: "Progress", count: stats.progress },
              { key: "RESOLVED", label: "Resolved", count: stats.resolved },
              { key: "CLOSED", label: "Closed", count: stats.closed },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={`radx-pill ${statusFilter === t.key ? "is-active" : ""}`}
                onClick={() => setStatusFilter(t.key)}
              >
                <span>{t.label}</span>
                <span className="radx-pill-count">{t.count}</span>
              </button>
            ))}
          </div>
        </section>

        {!loading && (
          <div className="radx-meta-bar">
            <span>
              Showing <strong>{filtered.length}</strong> of{" "}
              <strong>{stats.total}</strong> inquiries
            </span>
            {hasFilters && (
              <button
                type="button"
                className="radx-reset-link"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                }}
              >
                <RotateCcw size={12} /> Reset filters
              </button>
            )}
          </div>
        )}

        {/* CONTENT */}
        {loading ? (
          <PageLoader message="Loading inquiries…" />
        ) : filtered.length === 0 ? (
          <div className="radx-empty">
            <span className="radx-empty-icon">
              <Headphones size={26} />
            </span>
            <h3>No inquiries found</h3>
            <p>
              {hasFilters
                ? "Try clearing your search or status filter."
                : "Customer contact messages will appear here."}
            </p>
          </div>
        ) : (
          <div className="radx-grid">
            {pagination.paginatedItems.map((c) => (
              <ContactCard
                key={c.id}
                contact={c}
                draft={drafts[c.id]}
                busy={busyId === c.id}
                onDraftChange={(next) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [c.id]: {
                      status: prev[c.id]?.status || c.status,
                      message: prev[c.id]?.message || "",
                      ...next,
                    },
                  }))
                }
                onSubmit={() => handleUpdate(c)}
              />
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
    </div>
  );
}

function ContactCard({ contact: c, draft, busy, onDraftChange, onSubmit }) {
  const [openMenu, setOpenMenu] = useState(false);
  const cfg = STATUS_BADGE[c.status] || STATUS_BADGE.OPEN;
  const BadgeIcon = cfg.icon;
  const selectedStatus = draft?.status || c.status;
  const statusChanged = selectedStatus !== c.status;
  const needsMessage =
    selectedStatus === "RESOLVED" || selectedStatus === "CLOSED";

  return (
    <article className={`radx-card ${openMenu ? "is-dropdown-open" : ""}`}>
      <div className="radx-card-head">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: "linear-gradient(135deg, #8b1e3f, #4c0d21)",
              color: "#fde68a",
              fontSize: 12,
              fontWeight: 800,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {initials(c.name)}
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontWeight: 800,
                fontSize: "0.9rem",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {c.name}
            </div>
            <div
              style={{
                fontSize: 11.5,
                color: "#766267",
                display: "flex",
                alignItems: "center",
                gap: 4,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              <Mail size={11} /> {c.email}
            </div>
          </div>
        </div>
        <span className={`radx-badge tone-${cfg.tone}`}>
          <BadgeIcon size={11} />
          {cfg.label}
        </span>
      </div>

      <div className="radx-card-body">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {c.phone && (
            <span className="radx-badge tone-maroon">
              <Phone size={11} /> {c.phone}
            </span>
          )}
          <span className="radx-badge tone-slate">
            <Calendar size={11} />
            {c.createdAt
              ? new Date(c.createdAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "—"}
          </span>
        </div>

        <div>
          <strong style={{ display: "block", fontSize: "0.88rem", color: "#1e0d12" }}>
            {c.subject}
          </strong>
          <p
            style={{
              marginTop: 5,
              fontSize: "0.82rem",
              lineHeight: 1.52,
              color: "#4a3a3f",
            }}
          >
            {c.message}
          </p>
        </div>
      </div>

      <div
        className="radx-card-foot"
        style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}
      >
        <AdminSelect
          value={selectedStatus}
          options={CONTACT_STATUS_OPTIONS}
          disabled={busy}
          fullWidth
          ariaLabel={`Update status for ${c.name}`}
          onOpenChange={setOpenMenu}
          onChange={(val) => onDraftChange({ status: val })}
        />

        {needsMessage && (
          <textarea
            className="radx-textarea"
            rows={2}
            placeholder="Write resolution message emailed to customer…"
            value={draft?.message || ""}
            onChange={(e) => onDraftChange({ message: e.target.value })}
          />
        )}

        {(statusChanged || (needsMessage && (draft?.message || "").trim())) && (
          <button
            type="button"
            className="radx-btn-primary"
            style={{ width: "100%" }}
            disabled={busy}
            onClick={onSubmit}
          >
            {busy ? (
              <>
                <Loader2 size={14} className="radx-spin" />
                Sending…
              </>
            ) : (
              <>
                <Send size={14} />
                Update Status
              </>
            )}
          </button>
        )}
      </div>
    </article>
  );
}
