import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
  Tag,
  Zap,
} from "lucide-react";
import {
  createOrSendCampaign,
  fetchCampaigns,
  fetchVisitorLeads,
  runRetentionCycleNow,
} from "../api/admin/adminCampaignApi";
import AdminSelect from "../components/AdminSelect";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/AdminConsole.css";

const CAMPAIGN_TYPE_OPTIONS = [
  { value: "OFFER", label: "Store Offer" },
  { value: "SALE", label: "Flash / Seasonal Sale" },
  { value: "FESTIVAL", label: "Festival Celebration" },
  { value: "NEW_YEAR", label: "New Year Sale" },
  { value: "WINBACK", label: "Win-Back Offer" },
];

const PRESET_TEMPLATES = [
  {
    label: "New Year Sale",
    campaignType: "NEW_YEAR",
    title: "Happy New Year! Flat 15% OFF Storewide",
    subject: "New Year Sale at RAJBHOG — Flat 15% OFF on Groceries!",
    messageBody:
      "Celebrate the New Year with fresh kitchen staples, pure desi ghee, and aromatic spices. Enjoy flat 15% OFF on orders above ₹799!",
    couponCode: "NEWYEAR15",
    discountLabel: "NEW YEAR SPECIAL · 15% OFF",
  },
  {
    label: "Festival Special",
    campaignType: "FESTIVAL",
    title: "Festive Pantry Sale — Extra Savings on Dry Fruits & Ghee",
    subject: "RAJBHOG Festival Special: Pure Sweets, Ghee & Dry Fruits!",
    messageBody:
      "Make every celebration pure and memorable. Shop handpicked dry fruits, cold-pressed oils, and festive essentials with special savings.",
    couponCode: "FESTIVE10",
    discountLabel: "FESTIVAL OFFER · 10% OFF",
  },
  {
    label: "Weekend Sale",
    campaignType: "SALE",
    title: "Weekend Kirana Super Sale",
    subject: "Weekend Super Sale — Save Big on Daily Essentials!",
    messageBody:
      "Stock up your pantry for the week ahead with honest kirana pricing and same-day doorstep delivery from RAJBHOG.",
    couponCode: "FRESH15",
    discountLabel: "WEEKEND SALE · UP TO 15% OFF",
  },
];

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

export default function AdminCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [visitorStats, setVisitorStats] = useState({
    totalVisits: 0,
    subscribedLeadsCount: 0,
    leads: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [runningRetention, setRunningRetention] = useState(false);

  const [form, setForm] = useState({
    campaignType: "OFFER",
    title: "",
    subject: "",
    messageBody: "",
    couponCode: "",
    discountLabel: "",
    sendWhatsApp: true,
    scheduledFor: "",
  });

  const loadCampaigns = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const [res, leadsRes] = await Promise.all([
        fetchCampaigns(),
        fetchVisitorLeads().catch(() => ({ data: null })),
      ]);
      setCampaigns(Array.isArray(res.data) ? res.data : []);
      if (leadsRes?.data) {
        setVisitorStats({
          totalVisits: leadsRes.data.totalVisits || 0,
          subscribedLeadsCount: leadsRes.data.subscribedLeadsCount || 0,
          leads: Array.isArray(leadsRes.data.leads) ? leadsRes.data.leads : [],
        });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load campaigns"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCampaigns(false);
  }, [loadCampaigns]);

  const pagination = usePagination(campaigns, 6);

  const applyPreset = (p) => {
    setForm((prev) => ({
      ...prev,
      campaignType: p.campaignType,
      title: p.title,
      subject: p.subject,
      messageBody: p.messageBody,
      couponCode: p.couponCode,
      discountLabel: p.discountLabel,
    }));
    toast.success(`Loaded "${p.label}" template`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.subject.trim() || !form.messageBody.trim()) {
      toast.error("Title, email subject, and message body are required");
      return;
    }
    try {
      setSending(true);
      const payload = {
        campaignType: form.campaignType,
        title: form.title.trim(),
        subject: form.subject.trim(),
        messageBody: form.messageBody.trim(),
        couponCode: form.couponCode.trim() || null,
        discountLabel: form.discountLabel.trim() || null,
        sendWhatsApp: form.sendWhatsApp,
        scheduledFor: form.scheduledFor ? `${form.scheduledFor}:00` : null,
      };
      const res = await createOrSendCampaign(payload);
      toast.success(
        res?.data?.status === "SCHEDULED"
          ? "Campaign scheduled successfully!"
          : `Campaign sent to ${res?.data?.recipientCount || 0} registered customers!`,
      );
      setForm({
        campaignType: "OFFER",
        title: "",
        subject: "",
        messageBody: "",
        couponCode: "",
        discountLabel: "",
        sendWhatsApp: true,
        scheduledFor: "",
      });
      loadCampaigns(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to launch campaign"));
    } finally {
      setSending(false);
    }
  };

  const handleRunRetention = async () => {
    try {
      setRunningRetention(true);
      const res = await runRetentionCycleNow();
      const s = res?.data || {};
      toast.success(
        `Retention complete: ${s.reengagementEmailsSent || 0} login offers, ${s.winbackWalletCreditsIssued || 0} expiring wallet credits, ${s.scheduledCampaignsSent || 0} scheduled campaigns.`,
        { duration: 5000 },
      );
      loadCampaigns(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to run retention job"));
    } finally {
      setRunningRetention(false);
    }
  };

  return (
    <div className="radx-page">
      <div className="radx-container">
        <section className="radx-hero">
          <div className="radx-hero-left">
            <span className="radx-eyebrow">
              <Sparkles size={11} /> Automated Marketing &amp; Retention
            </span>
            <h1 className="radx-title">
              Campaigns &amp; <em>Win-Back</em>
            </h1>
            <p className="radx-sub">
              Send or schedule festival, New Year, and sale emails to all
              registered users, plus automated escalating discounts &amp;
              expiring wallet credits via Email and WhatsApp.
            </p>
          </div>
          <div className="radx-hero-actions">
            <button
              type="button"
              className="radx-btn-ghost"
              onClick={() => loadCampaigns(true)}
              disabled={refreshing || loading}
            >
              <RefreshCw size={15} className={refreshing ? "radx-spin" : ""} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              className="radx-btn-gold"
              onClick={handleRunRetention}
              disabled={runningRetention}
            >
              <Zap size={15} />
              <span>
                {runningRetention
                  ? "Running Retention…"
                  : "Run Retention Check Now"}
              </span>
            </button>
          </div>
          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <strong style={{ fontSize: "0.86rem", color: "#4c0d21" }}>
              Website Visitors &amp; Leads
            </strong>
            <p style={{ margin: "6px 0 0", fontSize: "0.78rem", color: "#6c575e", lineHeight: 1.45 }}>
              <strong>{visitorStats.totalVisits}</strong> tracked visits &middot;{" "}
              <strong>{visitorStats.subscribedLeadsCount}</strong> subscribed
              visitor emails automatically included in every promotional blast.
            </p>
          </div>
        </section>

        {/* Automation Rules Summary */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 14,
            marginBottom: 20,
            textAlign: "left",
          }}
        >
          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <strong style={{ fontSize: "0.86rem", color: "#4c0d21" }}>
              Escalating Inactive-Login Offers
            </strong>
            <p style={{ margin: "6px 0 0", fontSize: "0.78rem", color: "#6c575e", lineHeight: 1.45 }}>
              Daily at 10:00 AM IST: 7d inactive → 10% OFF (<code>MISSYOU10</code>),
              14d → 15% OFF (<code>COMEBACK15</code>), 30d+ → 20% OFF (<code>VIPBACK20</code>).
            </p>
          </div>
          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <strong style={{ fontSize: "0.86rem", color: "#4c0d21" }}>
              14-Day No-Order Wallet Bonus
            </strong>
            <p style={{ margin: "6px 0 0", fontSize: "0.78rem", color: "#6c575e", lineHeight: 1.45 }}>
              Credits ₹50 to customers with no orders in 14+ days, expiring
              automatically after 7 days, with Email &amp; WhatsApp alerts.
            </p>
          </div>
          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <strong style={{ fontSize: "0.86rem", color: "#4c0d21" }}>
              Festivals, Sales &amp; New Year Blasts
            </strong>
            <p style={{ margin: "6px 0 0", fontSize: "0.78rem", color: "#6c575e", lineHeight: 1.45 }}>
              Launch immediately or schedule future festival &amp; New Year
              campaigns to all verified customers.
            </p>
          </div>
          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <strong style={{ fontSize: "0.86rem", color: "#4c0d21" }}>
              Website Visitors &amp; Leads
            </strong>
            <p style={{ margin: "6px 0 0", fontSize: "0.78rem", color: "#6c575e", lineHeight: 1.45 }}>
              <strong>{visitorStats.totalVisits}</strong> tracked visits &middot;{" "}
              <strong>{visitorStats.subscribedLeadsCount}</strong> subscribed
              visitor emails automatically included in every promotional blast.
            </p>
          </div>
        </section>

        {/* Compose Campaign */}
        <section className="radx-card" style={{ padding: "20px 22px", marginBottom: 22, textAlign: "left" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <div style={{ textAlign: "left" }}>
              <h2 style={{ margin: 0, fontSize: "1.05rem", color: "#3d0919" }}>
                Compose Email &amp; WhatsApp Campaign
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: "0.78rem", color: "#766267" }}>
                Pick a preset or craft a custom offer for all registered customers.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {PRESET_TEMPLATES.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    padding: "7px 13px",
                    borderRadius: 999,
                    border: "1px solid rgba(109, 20, 49, 0.28)",
                    background: "#fff8eb",
                    color: "#6d1431",
                    cursor: "pointer",
                  }}
                  onClick={() => applyPreset(p)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="radx-row-2">
              <div className="radx-field">
                <label className="radx-label">Campaign Type</label>
                <AdminSelect
                  icon={Tag}
                  value={form.campaignType}
                  options={CAMPAIGN_TYPE_OPTIONS}
                  fullWidth
                  ariaLabel="Campaign type"
                  onChange={(val) => setForm((p) => ({ ...p, campaignType: val }))}
                />
              </div>
              <div className="radx-field">
                <label className="radx-label">Schedule For (optional — blank = send now)</label>
                <input
                  type="datetime-local"
                  className="radx-input"
                  value={form.scheduledFor}
                  onChange={(e) => setForm((p) => ({ ...p, scheduledFor: e.target.value }))}
                />
              </div>
            </div>

            <div className="radx-row-2">
              <div className="radx-field">
                <label className="radx-label">Campaign Headline</label>
                <input
                  type="text"
                  className="radx-input"
                  placeholder="e.g. Happy New Year! Flat 15% OFF"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                />
              </div>
              <div className="radx-field">
                <label className="radx-label">Email Subject</label>
                <input
                  type="text"
                  className="radx-input"
                  placeholder="e.g. New Year Sale at RAJBHOG!"
                  value={form.subject}
                  onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                />
              </div>
            </div>

            <div className="radx-row-2">
              <div className="radx-field">
                <label className="radx-label">Coupon Code (optional)</label>
                <input
                  type="text"
                  className="radx-input"
                  placeholder="e.g. NEWYEAR15"
                  value={form.couponCode}
                  onChange={(e) => setForm((p) => ({ ...p, couponCode: e.target.value.toUpperCase() }))}
                />
              </div>
              <div className="radx-field">
                <label className="radx-label">Discount Badge Label (optional)</label>
                <input
                  type="text"
                  className="radx-input"
                  placeholder="e.g. NEW YEAR SPECIAL · 15% OFF"
                  value={form.discountLabel}
                  onChange={(e) => setForm((p) => ({ ...p, discountLabel: e.target.value }))}
                />
              </div>
            </div>

            <div className="radx-field">
              <label className="radx-label">Message Body</label>
              <textarea
                rows={3}
                className="radx-input"
                style={{ minHeight: 82, resize: "vertical" }}
                placeholder="Write your festive, New Year, or sale message…"
                value={form.messageBody}
                onChange={(e) => setForm((p) => ({ ...p, messageBody: e.target.value }))}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: "0.84rem",
                  fontWeight: 700,
                  color: "#3d0919",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={form.sendWhatsApp}
                  onChange={(e) => setForm((p) => ({ ...p, sendWhatsApp: e.target.checked }))}
                />
                <MessageSquare size={15} color="#15803d" />
                <span>Also send WhatsApp alert to customers with phone numbers</span>
              </label>

              <button
                type="submit"
                className="radx-btn-gold"
                disabled={sending}
              >
                <Send size={15} />
                <span>
                  {sending
                    ? "Sending…"
                    : form.scheduledFor
                      ? "Schedule Campaign"
                      : "Send Campaign Now"}
                </span>
              </button>
            </div>
          </form>
          <div className="radx-card" style={{ padding: "16px 18px", textAlign: "left", alignItems: "flex-start" }}>
            <strong style={{ fontSize: "0.86rem", color: "#4c0d21" }}>
              Website Visitors &amp; Leads
            </strong>
            <p style={{ margin: "6px 0 0", fontSize: "0.78rem", color: "#6c575e", lineHeight: 1.45 }}>
              <strong>{visitorStats.totalVisits}</strong> tracked visits &middot;{" "}
              <strong>{visitorStats.subscribedLeadsCount}</strong> subscribed
              visitor emails automatically included in every promotional blast.
            </p>
          </div>
        </section>

        {/* Campaign History */}
        {loading ? (
          <PageLoader message="Loading campaigns…" />
        ) : campaigns.length === 0 ? (
          <div className="radx-card" style={{ padding: "28px 20px", textAlign: "center" }}>
            <Mail size={28} color="#8b1e3f" />
            <h3 style={{ margin: "10px 0 4px", fontSize: "1rem" }}>No campaigns sent yet</h3>
            <p style={{ margin: 0, fontSize: "0.84rem", color: "#766267" }}>
              Use the composer above to send or schedule your first sale or festival email!
            </p>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {pagination.paginatedItems.map((c) => (
                <article
                  key={c.id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #eadfce",
                    borderRadius: 16,
                    padding: "16px 18px",
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 14,
                    flexWrap: "wrap",
                    textAlign: "left",
                    boxShadow: "0 8px 22px -18px rgba(49, 8, 21, 0.16)",
                  }}
                >
                  <div style={{ minWidth: 220, flex: 1, textAlign: "left" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span
                        style={{
                          padding: "3px 9px",
                          borderRadius: 999,
                          background: "#faedf1",
                          color: "#6d1431",
                          fontSize: "0.7rem",
                          fontWeight: 800,
                        }}
                      >
                        {c.campaignType}
                      </span>
                      <strong style={{ fontSize: "0.95rem", color: "#1e0d12" }}>
                        {c.title}
                      </strong>
                      {c.couponCode && (
                        <code
                          style={{
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "#fff8eb",
                            border: "1px dashed #c88f19",
                            color: "#6d1431",
                            fontSize: "0.74rem",
                            fontWeight: 800,
                          }}
                        >
                          {c.couponCode}
                        </code>
                      )}
                    </div>
                    <p style={{ margin: "6px 0 0", fontSize: "0.83rem", color: "#544247", lineHeight: 1.5 }}>
                      {c.messageBody}
                    </p>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: 6,
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "4px 10px",
                        borderRadius: 999,
                        fontSize: "0.74rem",
                        fontWeight: 800,
                        background: c.status === "SENT" ? "#ecfdf3" : "#fff7ed",
                        color: c.status === "SENT" ? "#15803d" : "#b45309",
                      }}
                    >
                      {c.status === "SENT" ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                      <span>{c.status}</span>
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#766267", display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <Calendar size={12} />
                      <span>
                        {c.status === "SENT"
                          ? `${c.recipientCount || 0} sent · ${fmtDate(c.sentAt)}`
                          : `Scheduled: ${fmtDate(c.scheduledFor)}`}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <Pagination
              page={pagination.page}
              pageSize={pagination.pageSize}
              totalItems={pagination.totalItems}
              totalPages={pagination.totalPages}
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
              label="campaigns"
            />
          </>
        )}
      </div>
    </div>
  );
}
