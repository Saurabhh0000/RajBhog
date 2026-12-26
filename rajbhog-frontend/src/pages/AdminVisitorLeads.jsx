import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Globe,
  Mail,
  RefreshCw,
  Search,
  Smartphone,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { fetchVisitorLeads } from "../api/admin/adminCampaignApi";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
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
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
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

  const captureRate = useMemo(() => {
    if (totalVisits <= 0) return "0%";
    return `${Math.min(100, Math.round((subscribedCount / totalVisits) * 100))}%`;
  }, [totalVisits, subscribedCount]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (filter === "SUBSCRIBED" && !lead.subscribed) return false;
      if (filter === "UNSUBSCRIBED" && lead.subscribed) return false;
      if (filter === "WHATSAPP" && (!lead.subscribed || !lead.phoneNumber)) return false;
      if (!q) return true;
      return (
        String(lead.email || "").toLowerCase().includes(q) ||
        String(lead.fullName || "").toLowerCase().includes(q) ||
        String(lead.phoneNumber || "").toLowerCase().includes(q) ||
        String(lead.utmSource || "").toLowerCase().includes(q) ||
        String(lead.sourcePage || "").toLowerCase().includes(q)
      );
    });
  }, [leads, search, filter]);

  const pagination = usePagination(filteredLeads, 6);

  return (
    <div className="radx-page">
      <div className="radx-container">
        <section className="radx-hero">
          <div className="radx-hero-left">
            <span className="radx-eyebrow">
              <Sparkles size={11} /> Visitor Marketing Audience
            </span>
            <h1 className="radx-title">
              Website Visitors &amp; <em>Leads</em>
            </h1>
            <p className="radx-sub">
              Track storefront traffic and manage opted-in guest subscribers
              automatically included in your promotional email and WhatsApp
              campaigns.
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

        {/* KPI Cards */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 14,
            marginBottom: 20,
          }}
        >
          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.74rem", fontWeight: 800, color: "#766267", textTransform: "uppercase" }}>
              <Globe size={14} /> Total Website Visits
            </span>
            <strong style={{ fontSize: "1.65rem", color: "#4c0d21", marginTop: 6 }}>
              {totalVisits.toLocaleString("en-IN")}
            </strong>
          </div>

          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.74rem", fontWeight: 800, color: "#15803d", textTransform: "uppercase" }}>
              <Mail size={14} /> Subscribed Email Leads
            </span>
            <strong style={{ fontSize: "1.65rem", color: "#15803d", marginTop: 6 }}>
              {subscribedCount.toLocaleString("en-IN")}
            </strong>
          </div>

          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.74rem", fontWeight: 800, color: "#b87b0e", textTransform: "uppercase" }}>
              <TrendingUp size={14} /> Lead Capture Rate
            </span>
            <strong style={{ fontSize: "1.65rem", color: "#b87b0e", marginTop: 6 }}>
              {captureRate}
            </strong>
          </div>

          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.74rem", fontWeight: 800, color: "#6d28d9", textTransform: "uppercase" }}>
              <Smartphone size={14} /> WhatsApp-Ready Leads
            </span>
            <strong style={{ fontSize: "1.65rem", color: "#6d28d9", marginTop: 6 }}>
              {whatsappReadyCount.toLocaleString("en-IN")}
            </strong>
          </div>
        </section>

        {/* Filter & Table */}
        <section className="radx-card" style={{ padding: 20, textAlign: "left" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 16,
              width: "100%",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {[
                { key: "ALL", label: `All (${leads.length})` },
                { key: "SUBSCRIBED", label: `Subscribed (${subscribedCount})` },
                { key: "WHATSAPP", label: `WhatsApp Ready (${whatsappReadyCount})` },
                { key: "UNSUBSCRIBED", label: `Unsubscribed (${Math.max(0, leads.length - subscribedCount)})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={filter === tab.key ? "radx-btn-maroon" : "radx-btn-outline"}
                  style={{ padding: "7px 14px", fontSize: "0.8rem" }}
                  onClick={() => setFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="radx-input-wrap" style={{ minWidth: 240, maxWidth: 320, flex: "1 1 240px" }}>
              <Search size={15} className="radx-input-ico" />
              <input
                type="text"
                className="radx-input has-ico"
                placeholder="Search name, email, phone, source…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <PageLoader message="Loading website visitor leads…" />
          ) : filteredLeads.length === 0 ? (
            <div style={{ padding: "28px 16px", textAlign: "center", color: "#766267", fontSize: "0.9rem" }}>
              No visitor leads match the current filter.
            </div>
          ) : (
            <>
              <div style={{ width: "100%", overflowX: "auto", border: "1px solid #eadfce", borderRadius: 14 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84rem" }}>
                  <thead>
                    <tr style={{ background: "#fcf8f2", borderBottom: "1px solid #eadfce", textAlign: "left" }}>
                      <th style={{ padding: "11px 14px", fontSize: "0.72rem", color: "#766267", textTransform: "uppercase" }}>#</th>
                      <th style={{ padding: "11px 14px", fontSize: "0.72rem", color: "#766267", textTransform: "uppercase" }}>Visitor Name</th>
                      <th style={{ padding: "11px 14px", fontSize: "0.72rem", color: "#766267", textTransform: "uppercase" }}>Email</th>
                      <th style={{ padding: "11px 14px", fontSize: "0.72rem", color: "#766267", textTransform: "uppercase" }}>WhatsApp / Phone</th>
                      <th style={{ padding: "11px 14px", fontSize: "0.72rem", color: "#766267", textTransform: "uppercase" }}>Source / Device</th>
                      <th style={{ padding: "11px 14px", fontSize: "0.72rem", color: "#766267", textTransform: "uppercase" }}>Visits</th>
                      <th style={{ padding: "11px 14px", fontSize: "0.72rem", color: "#766267", textTransform: "uppercase" }}>Last Seen</th>
                      <th style={{ padding: "11px 14px", fontSize: "0.72rem", color: "#766267", textTransform: "uppercase" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagination.pageItems.map((lead, idx) => (
                      <tr key={lead.id} style={{ borderBottom: "1px solid #f3eadc" }}>
                        <td style={{ padding: "12px 14px", color: "#766267", fontWeight: 700 }}>
                          {pagination.startIdx + idx + 1}
                        </td>
                        <td style={{ padding: "12px 14px", color: "#1e0d12", fontWeight: 700 }}>
                          {lead.fullName || "Storefront Guest"}
                        </td>
                        <td style={{ padding: "12px 14px", color: "#4a3a3f" }}>{lead.email}</td>
                        <td style={{ padding: "12px 14px", color: "#4a3a3f" }}>
                          {lead.phoneNumber || "—"}
                        </td>
                        <td style={{ padding: "12px 14px", color: "#766267", fontSize: "0.78rem" }}>
                          {(lead.utmSource || lead.sourcePage || "/")}
                          {lead.deviceType ? ` · ${lead.deviceType}` : ""}
                        </td>
                        <td style={{ padding: "12px 14px", color: "#1e0d12", fontWeight: 700 }}>
                          {lead.visitCount || 1}
                        </td>
                        <td style={{ padding: "12px 14px", color: "#766267", fontSize: "0.78rem" }}>
                          {fmtDate(lead.lastVisitedAt || lead.createdAt)}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              padding: "3px 10px",
                              borderRadius: 999,
                              fontSize: "0.72rem",
                              fontWeight: 800,
                              background: lead.subscribed ? "#ecfdf3" : "#f1f5f9",
                              color: lead.subscribed ? "#15803d" : "#475569",
                            }}
                          >
                            {lead.subscribed ? "Subscribed" : "Unsubscribed"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: 16 }}>
                <Pagination {...pagination} />
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
