import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowDownLeft,
  ArrowUpRight,
  LayoutGrid,
  List,
  Search,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { fetchWallet, fetchWalletTransactions } from "../api/user/walletApi";
import PageLoader from "../components/PageLoader";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import { useLiveUpdates } from "../hooks/useLiveUpdates";
import "../styles/UserPortal.css";

function fmtDate(str) {
  if (!str) return "—";
  return new Date(str).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function UserWallet() {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filter, setFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("list");

  useEffect(() => {
    let active = true;
    Promise.all([fetchWallet(), fetchWalletTransactions()])
      .then(([walletRes, txRes]) => {
        if (!active) return;
        setWallet(walletRes.data);
        setTransactions(Array.isArray(txRes.data) ? txRes.data : []);
      })
      .catch((e) => {
        if (active) {
          toast.error(e?.response?.data?.message || "Failed to load wallet");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useLiveUpdates(["PAYMENT_UPDATED", "ORDER_STATUS", "QC_PASSED"], () => {
    Promise.all([fetchWallet(), fetchWalletTransactions()])
      .then(([walletRes, txRes]) => {
        setWallet(walletRes.data);
        setTransactions(Array.isArray(txRes.data) ? txRes.data : []);
      })
      .catch(() => {});
  });

  const filtered = transactions.filter((tx) => {
    const matchType = filter === "ALL" || tx.type === filter;
    const q = debouncedSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      (tx.description || "").toLowerCase().includes(q) ||
      (tx.reference || "").toLowerCase().includes(q) ||
      String(tx.amount || "").includes(q);
    return matchType && matchSearch;
  });

  const pagination = usePagination(filtered, 6);

  const totalCredit = transactions
    .filter((t) => t.type === "CREDIT")
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalDebit = transactions
    .filter((t) => t.type === "DEBIT")
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  if (loading) {
    return (
      <div className="rup-page">
        <PageLoader message="Loading your wallet…" />
      </div>
    );
  }

  return (
    <div className="rup-page">
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Sparkles size={11} /> Store Credits &amp; Refunds
          </span>
          <h1 className="rup-title">
            My <em>Wallet</em>
          </h1>
          <p className="rup-sub">
            Instant refunds, order payments, and live balance tracked in one
            place.
          </p>
        </div>
      </section>

      <section className="rup-stats">
        <div className="rup-stat is-highlight">
          <span className="rup-stat-ico tone-gold">
            <Wallet size={20} />
          </span>
          <div className="rup-stat-body">
            <span className="rup-stat-label">Available Balance</span>
            <strong className="rup-stat-value">
              ₹{Number(wallet?.balance || 0).toLocaleString("en-IN")}
            </strong>
          </div>
        </div>

        <div className="rup-stat">
          <span className="rup-stat-ico tone-green">
            <ArrowDownLeft size={20} />
          </span>
          <div className="rup-stat-body">
            <span className="rup-stat-label">Total Received</span>
            <strong className="rup-stat-value">
              +₹{totalCredit.toLocaleString("en-IN")}
            </strong>
          </div>
        </div>

        <div className="rup-stat">
          <span className="rup-stat-ico tone-rose">
            <ArrowUpRight size={20} />
          </span>
          <div className="rup-stat-body">
            <span className="rup-stat-label">Total Spent</span>
            <strong className="rup-stat-value">
              −₹{totalDebit.toLocaleString("en-IN")}
            </strong>
          </div>
        </div>
      </section>

      <section className="rup-panel">
        <div className="rup-section-head">
          <div className="rup-section-title">
            <span className="rup-section-ico">
              <Wallet size={18} />
            </span>
            <h2>Transaction History</h2>
          </div>

          <div className="rup-view-toggle">
            <button
              type="button"
              className={`rup-view-btn ${viewMode === "list" ? "is-active" : ""}`}
              onClick={() => setViewMode("list")}
            >
              <List size={15} />
            </button>
            <button
              type="button"
              className={`rup-view-btn ${viewMode === "grid" ? "is-active" : ""}`}
              onClick={() => setViewMode("grid")}
            >
              <LayoutGrid size={15} />
            </button>
          </div>
        </div>

        <div className="rup-toolbar" style={{ padding: "10px 12px" }}>
          <div className="rup-search">
            <Search size={15} className="rup-search-ico" />
            <input
              type="text"
              placeholder="Search description, ref or amount…"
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
            {[
              { key: "ALL", label: "All" },
              { key: "CREDIT", label: "Received" },
              { key: "DEBIT", label: "Spent" },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={`rup-pill ${filter === t.key ? "is-active" : ""}`}
                onClick={() => setFilter(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            compact
            icon={Wallet}
            title={
              search || filter !== "ALL"
                ? "No matching wallet transactions"
                : "No wallet transactions yet"
            }
            description={
              search || filter !== "ALL"
                ? "No wallet entries match your current search or credit/debit filter."
                : "Refunds from cancelled or returned orders, wallet top-ups, and promotional credits will appear here."
            }
            primaryAction={
              search || filter !== "ALL"
                ? {
                    label: "Clear Filters",
                    onClick: () => {
                      setSearch("");
                      setFilter("ALL");
                    },
                  }
                : undefined
            }
          />
        ) : viewMode === "list" ? (
          <div className="rup-list">
            {pagination.paginatedItems.map((tx) => {
              const credit = tx.type === "CREDIT";
              return (
                <div className="rup-row" key={tx.transactionRef}>
                  <span
                    className={`rup-stat-ico ${
                      credit ? "tone-green" : "tone-rose"
                    }`}
                  >
                    {credit ? (
                      <ArrowDownLeft size={18} />
                    ) : (
                      <ArrowUpRight size={18} />
                    )}
                  </span>
                  <div className="rup-row-main">
                    <div className="rup-row-title">
                      {credit ? "Refund / Credit" : "Wallet Payment"}
                    </div>
                    <div className="rup-row-sub">
                      {tx.description || "Wallet transaction"}
                      {tx.reference ? ` · #${tx.reference.replace("ORDER_", "")}` : ""}
                    </div>
                  </div>
                  <div className="rup-tx-right">
                    <div
                      className={`rup-row-amt ${
                        credit ? "is-credit" : "is-debit"
                      }`}
                    >
                      {credit ? "+" : "−"}₹
                      {Number(tx.amount || 0).toLocaleString("en-IN")}
                    </div>
                    <small style={{ color: "#766267", fontSize: 11 }}>
                      {fmtDate(tx.createdAt)}
                    </small>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rup-grid">
            {pagination.paginatedItems.map((tx) => {
              const credit = tx.type === "CREDIT";
              return (
                <article className="rup-card" key={tx.transactionRef}>
                  <div className="rup-card-head">
                    <span
                      className={`rup-stat-ico ${
                        credit ? "tone-green" : "tone-rose"
                      }`}
                      style={{ width: 38, height: 38 }}
                    >
                      {credit ? (
                        <ArrowDownLeft size={17} />
                      ) : (
                        <ArrowUpRight size={17} />
                      )}
                    </span>
                    <span
                      className={`rup-row-amt ${
                        credit ? "is-credit" : "is-debit"
                      }`}
                    >
                      {credit ? "+" : "−"}₹
                      {Number(tx.amount || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <strong style={{ fontSize: "0.9rem" }}>
                      {credit ? "Refund / Credit" : "Wallet Payment"}
                    </strong>
                    <p
                      style={{
                        fontSize: "0.8rem",
                        color: "#766267",
                        marginTop: 4,
                      }}
                    >
                      {tx.description}
                    </p>
                  </div>
                  <small style={{ color: "#8b767c", fontSize: 11 }}>
                    {fmtDate(tx.createdAt)}
                  </small>
                </article>
              );
            })}
          </div>
        )}

        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
          label="transactions"
        />
      </section>
    </div>
  );
}
