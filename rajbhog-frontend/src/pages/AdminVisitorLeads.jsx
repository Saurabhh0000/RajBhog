import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Mail,
  RefreshCw,
  Search,
  Smartphone,
  Sparkles,
  TrendingUp,
  X,
  XCircle,
} from "lucide-react";
import { fetchVisitorLeads } from "../api/admin/adminCampaignApi";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import { adminRoute } from "../routes/adminPath";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/AdminConsole.css";

function fmtDate(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminVisitorLeads() {
  const [totalVisits, setTotalVisits] = useState(0);
  const [subscribedCount, setSubscribedCount] = useState(0);
  const [leads, setLeads] = useState([]);
  const [recentVisits, setRecentVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filter, setFilter] = useState("ALL");

  const loadLeads = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await fetchVisitorLeads();
      const data = res?.data || {};
      setTotalVisits(Number(data.totalVisits || 0));
      setSubscribedCount(Number(data.subscribedLeadsCount || 0));
      setLeads(Array.isArray(data.leads) ? data.leads : []);
      setRecentVisits(Array.isArray(data.recentVisits) ? data.recentVisits : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load website visitor leads"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadLeads(false);
  }, [loadLeads]);

  const whatsappReadyCount = useMemo(
    () => leads.filter((l) => l.subscribed && l.phoneNumber).length,
    [leads],
  );

  const unsubscribedCount = useMemo(
    () => leads.filter((l) => !l.subscribed).length,
    [leads],
  );

  const captureRate = useMemo(() => {
    if (totalVisits <= 0) return "0%";
    return `${Math.min(100, Math.round((subscribedCount / totalVisits) * 100))}%`;
  }, [totalVisits, subscribedCount]);

  const filteredLeads = useMemo(() => {
    if (filter === "VISITS") return [];
    const q = debouncedSearch.trim().toLowerCase();
    return leads.filter((lead) => {
      if (filter === "SUBSCRIBED" && !lead.subscribed) return false;
      if (filter === "UNSUBSCRIBED" && lead.subscribed) return false;
      if (filter === "WHATSAPP" && (!lead.subscribed || !lead.phoneNumber)) return false;
      if (!q) return true;
      return (
        String(lead.email || "").toLowerCase().includes(q) ||
        String(lead.fullName || "").toLowerCase().includes(q) ||
        String(lead.phoneNumber || "").toLowerCase().includes(q) ||
        String(lead.ipAddress || "").toLowerCase().includes(q) ||
        String(lead.deviceName || "").toLowerCase().includes(q) ||
        String(lead.utmSource || "").toLowerCase().includes(q) ||
        String(lead.sourcePage || "").toLowerCase().includes(q)
      );
    });
  }, [leads, debouncedSearch, filter]);

  const filteredVisits = useMemo(() => {
    if (filter !== "VISITS") return [];
    const q = debouncedSearch.trim().toLowerCase();
    return recentVisits.filter((v) => {
      if (!q) return true;
      return (
        String(v.ipAddress || "").toLowerCase().includes(q) ||
        String(v.deviceName || "").toLowerCase().includes(q) ||
        String(v.deviceType || "").toLowerCase().includes(q) ||
        String(v.landingPage || "").toLowerCase().includes(q) ||
        String(v.referrer || "").toLowerCase().includes(q)
      );
    });
  }, [recentVisits, debouncedSearch, filter]);

  const activeRows = filter === "VISITS" ? filteredVisits : filteredLeads;
  const pagination = usePagination(activeRows, 6);

  return (
    <div className="radx-page">
      <div className="radx-container">
        {/* HERO */}
        <section className="radx-hero">
          <div className="radx-hero-left">
            <span className="radx-eyebrow">
              <Sparkles size={11} /> Visitor Marketing Audience
            </span>
            <h1 className="radx-title">
              Website Visitors &amp; <em>Leads</em>
            </h1>
            <p className="radx-sub">
              Capture visitor device, IP address, and opted-in emails. New
              subscribers receive an automatic welcome promo email and are
              included in all campaigns.
            </p>
          </div>
          <div className="radx-hero-actions">
            <button
              type="button"
              className="radx-btn-ghost"
              onClick={() => loadLeads(true)}
              disabled={refreshing || loading}
            >
              <RefreshCw size={15} className={refreshing ? "radx-spin" : ""} />
              <span>Refresh</span>
            </button>
            <Link to={adminRoute("campaigns")} className="radx-btn-gold">
              <span>Launch Campaign</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        {/* KPI STATS */}
        <section className="radx-stats is-4">
          <button
            type="button"
            className={`radx-stat ${filter === "VISITS" ? "is-selected" : ""}`}
            onClick={() => setFilter("VISITS")}
          >
            <span className="radx-stat-icon tone-maroon">
              <Globe size={18} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Website Visits</span>
              <strong className="radx-stat-value">
                {totalVisits.toLocaleString("en-IN")}
              </strong>
            </span>
          </button>

          <button
            type="button"
            className={`radx-stat ${filter === "SUBSCRIBED" ? "is-selected" : ""}`}
            onClick={() => setFilter("SUBSCRIBED")}
          >
            <span className="radx-stat-icon tone-green">
              <Mail size={18} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Subscribed Leads</span>
              <strong className="radx-stat-value">
                {subscribedCount.toLocaleString("en-IN")}
              </strong>
            </span>
          </button>

          <div className="radx-stat" style={{ cursor: "default" }}>
            <span className="radx-stat-icon tone-amber">
              <TrendingUp size={18} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">Capture Rate</span>
              <strong className="radx-stat-value">{captureRate}</strong>
            </span>
          </div>

          <button
            type="button"
            className={`radx-stat ${filter === "WHATSAPP" ? "is-selected" : ""}`}
            onClick={() => setFilter("WHATSAPP")}
          >
            <span className="radx-stat-icon tone-violet">
              <Smartphone size={18} />
            </span>
            <span className="radx-stat-body">
              <span className="radx-stat-label">WhatsApp Ready</span>
              <strong className="radx-stat-value">
                {whatsappReadyCount.toLocaleString("en-IN")}
              </strong>
            </span>
          </button>
        </section>

        {/* TOOLBAR */}
        <section className="radx-toolbar">
          <div className="radx-search">
            <Search size={16} className="radx-search-icon" />
            <input
              type="text"
              placeholder="Search name, email, IP, device, source…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="radx-search-clear"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="radx-pills">
            {[
              { key: "ALL", label: "All Leads", count: leads.length },
              { key: "SUBSCRIBED", label: "Subscribed", count: subscribedCount },
              { key: "WHATSAPP", label: "WhatsApp Ready", count: whatsappReadyCount },
              { key: "UNSUBSCRIBED", label: "Unsubscribed", count: unsubscribedCount },
              { key: "VISITS", label: "Recent Visits", count: recentVisits.length },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={`radx-pill ${filter === t.key ? "is-active" : ""}`}
                onClick={() => setFilter(t.key)}
              >
                <span>{t.label}</span>
                <span className="radx-pill-count">{t.count}</span>
              </button>
            ))}
          </div>
        </section>

        {/* TABLE */}
        <section className="radx-panel" style={{ padding: 0, overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: 28 }}>
              <PageLoader message="Loading website visitor leads…" />
            </div>
          ) : filter === "VISITS" ? (
            <>
              <div style={{ width: "100%", overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "0.86rem",
                    minWidth: 760,
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        background: "#fcf8f2",
                        borderBottom: "1px solid #eadfce",
                        textAlign: "left",
                      }}
                    >
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>#</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>IP Address</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Device Name</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Type</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Landing Page</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Referrer / UTM</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Visited At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagination.paginatedItems.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ padding: "42px 18px", textAlign: "center", color: "#766267", fontSize: "0.9rem" }}>
                          No website visits recorded yet.
                        </td>
                      </tr>
                    ) : (
                      pagination.paginatedItems.map((visit, idx) => (
                        <tr key={visit.id} style={{ borderBottom: "1px solid #f3eadc", background: "#ffffff" }}>
                          <td style={{ padding: "13px 16px", color: "#766267", fontWeight: 700 }}>
                            {(pagination.page - 1) * pagination.pageSize + idx + 1}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#1e0d12", fontWeight: 700, fontFamily: "monospace" }}>
                            {visit.ipAddress || "—"}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#4a3a3f", fontWeight: 600 }}>
                            {visit.deviceName || "Unknown Device"}
                          </td>
                          <td style={{ padding: "13px 16px" }}>
                            <span className="radx-badge tone-maroon">
                              {visit.deviceType || "DESKTOP"}
                            </span>
                          </td>
                          <td style={{ padding: "13px 16px", color: "#4a3a3f" }}>
                            {visit.landingPage || "/"}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#766267", fontSize: "0.8rem" }}>
                            {visit.utmSource || visit.referrer || "Direct"}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#766267", fontSize: "0.8rem", whiteSpace: "nowrap" }}>
                            {fmtDate(visit.visitedAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {pagination.showPagination && (
                <div style={{ padding: "14px 16px", borderTop: "1px solid #f3eadc" }}>
                  <Pagination
                    page={pagination.page}
                    pageSize={pagination.pageSize}
                    totalItems={pagination.totalItems}
                    totalPages={pagination.totalPages}
                    onPageChange={pagination.setPage}
                    onPageSizeChange={pagination.setPageSize}
                  />
                </div>
              )}
            </>
          ) : (
            <>
              <div style={{ width: "100%", overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "0.86rem",
                    minWidth: 920,
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        background: "#fcf8f2",
                        borderBottom: "1px solid #eadfce",
                        textAlign: "left",
                      }}
                    >
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>#</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Visitor</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Email Address</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>WhatsApp / Phone</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>IP Address</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Device &amp; Source</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Visits</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Last Seen</th>
                      <th style={{ padding: "13px 16px", fontSize: "0.72rem", fontWeight: 800, color: "#766267", textTransform: "uppercase", letterSpacing: "0.06em" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagination.paginatedItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          style={{
                            padding: "42px 18px",
                            textAlign: "center",
                            color: "#766267",
                            fontSize: "0.9rem",
                          }}
                        >
                          {leads.length === 0
                            ? "No visitor leads captured yet. Guests who subscribe from the storefront offers section will appear in this table."
                            : "No visitor leads match your current filter or search."}
                        </td>
                      </tr>
                    ) : (
                      pagination.paginatedItems.map((lead, idx) => (
                        <tr
                          key={lead.id}
                          style={{
                            borderBottom: "1px solid #f3eadc",
                            background: "#ffffff",
                          }}
                        >
                          <td style={{ padding: "13px 16px", color: "#766267", fontWeight: 700 }}>
                            {(pagination.page - 1) * pagination.pageSize + idx + 1}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#1e0d12", fontWeight: 700 }}>
                            {lead.fullName || "Storefront Guest"}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#4a3a3f", fontWeight: 600 }}>
                            {lead.email}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#4a3a3f" }}>
                            {lead.phoneNumber || <span style={{ color: "#a19094" }}>—</span>}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#4a3a3f", fontFamily: "monospace", fontSize: "0.8rem" }}>
                            {lead.ipAddress || "—"}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#766267", fontSize: "0.8rem" }}>
                            <div>{lead.deviceName || lead.deviceType || "Unknown"}</div>
                            <div style={{ fontSize: "0.74rem", color: "#8c787d" }}>
                              {lead.utmSource || lead.sourcePage || "/"}
                            </div>
                          </td>
                          <td style={{ padding: "13px 16px", color: "#1e0d12", fontWeight: 800 }}>
                            {lead.visitCount || 1}
                          </td>
                          <td style={{ padding: "13px 16px", color: "#766267", fontSize: "0.8rem", whiteSpace: "nowrap" }}>
                            {fmtDate(lead.lastVisitedAt || lead.createdAt)}
                          </td>
                          <td style={{ padding: "13px 16px" }}>
                            <span
                              className={`radx-badge ${
                                lead.subscribed ? "tone-green" : "tone-slate"
                              }`}
                            >
                              {lead.subscribed ? (
                                <CheckCircle2 size={12} />
                              ) : (
                                <XCircle size={12} />
                              )}
                              <span>
                                {lead.subscribed ? "Subscribed" : "Unsubscribed"}
                              </span>
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {pagination.showPagination && (
                <div style={{ padding: "14px 16px", borderTop: "1px solid #f3eadc" }}>
                  <Pagination
                    page={pagination.page}
                    pageSize={pagination.pageSize}
                    totalItems={pagination.totalItems}
                    totalPages={pagination.totalPages}
                    onPageChange={pagination.setPage}
                    onPageSizeChange={pagination.setPageSize}
                  />
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
