import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpDown,
  LayoutGrid,
  List,
  Search,
  ShoppingBasket,
  Sparkles,
  X,
} from "lucide-react";
import { getCategories } from "../api/public/categoryApi";
import PageLoader from "../components/PageLoader";
import { useDebounce } from "../hooks/useDebounce";
import "../styles/UserPortal.css";

export default function UserCategories() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [sort, setSort] = useState("default");
  const [viewMode, setViewMode] = useState("grid");

  useEffect(() => {
    let active = true;
    getCategories()
      .then((res) => {
        if (active) setCategories(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setCategories([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const kw = debouncedSearch.trim().toLowerCase();
    let list = categories.filter(
      (c) => !kw || (c.name || "").toLowerCase().includes(kw),
    );
    if (sort === "az") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "za") list = [...list].sort((a, b) => b.name.localeCompare(a.name));
    return list;
  }, [categories, debouncedSearch, sort]);

  return (
    <div className="rup-page">
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Sparkles size={11} /> Fresh Daily Aisles
          </span>
          <h1 className="rup-title">
            All <em>Categories</em>
          </h1>
          <p className="rup-sub">
            Browse spices, edible oils, grains, dairy, snacks, and everyday
            essentials curated for your kitchen.
          </p>
        </div>
      </section>

      <section className="rup-toolbar">
        <div className="rup-search">
          <Search size={15} className="rup-search-ico" />
          <input
            type="text"
            placeholder="Search categories…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="rup-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="rup-pills">
          {[
            { value: "default", label: "Featured" },
            { value: "az", label: "A → Z" },
            { value: "za", label: "Z → A" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`rup-pill ${sort === opt.value ? "is-active" : ""}`}
              onClick={() => setSort(opt.value)}
            >
              <ArrowUpDown size={11} />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>

        <div className="rup-view-toggle">
          <button
            type="button"
            className={`rup-view-btn ${viewMode === "grid" ? "is-active" : ""}`}
            onClick={() => setViewMode("grid")}
            title="Grid view"
          >
            <LayoutGrid size={15} />
          </button>
          <button
            type="button"
            className={`rup-view-btn ${viewMode === "list" ? "is-active" : ""}`}
            onClick={() => setViewMode("list")}
            title="List view"
          >
            <List size={15} />
          </button>
        </div>
      </section>

      {loading ? (
        <PageLoader message="Loading categories…" />
      ) : filtered.length === 0 ? (
        <div className="rup-empty">
          <span className="rup-empty-ico">
            <ShoppingBasket size={26} />
          </span>
          <h3>{search ? "No matching categories" : "No categories yet"}</h3>
          <p>
            {search
              ? `We couldn't find any aisle matching "${search}".`
              : "Categories will appear here once added."}
          </p>
          {search && (
            <button
              type="button"
              className="rup-btn-outline"
              onClick={() => setSearch("")}
            >
              Clear Search
            </button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        <div className="rup-cat-grid">
          {filtered.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="rup-cat-card"
              onClick={() => navigate(`/user/category/${cat.slug}`)}
            >
              <div className="rup-cat-media">
                {cat.imageUrl ? (
                  <img src={cat.imageUrl} alt={cat.name} loading="lazy" />
                ) : (
                  <span className="rup-cat-fallback">
                    {(cat.name || "R").charAt(0)}
                  </span>
                )}
              </div>
              <div className="rup-cat-body">
                <strong>{cat.name}</strong>
                <span>
                  <ArrowRight size={13} />
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rup-list">
          {filtered.map((cat) => (
            <div
              key={cat.id}
              role="button"
              tabIndex={0}
              className="rup-row is-clickable"
              onClick={() => navigate(`/user/category/${cat.slug}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter") navigate(`/user/category/${cat.slug}`);
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  overflow: "hidden",
                  background: "#f8f2e8",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <span className="rup-cat-fallback" style={{ fontSize: "1.4rem" }}>
                    {(cat.name || "R").charAt(0)}
                  </span>
                )}
              </div>
              <div className="rup-row-main">
                <div className="rup-row-title">{cat.name}</div>
                <div className="rup-row-sub">
                  {cat.description || "RAJBHOG curated collection"}
                </div>
              </div>
              <ArrowRight size={16} color="#8b1e3f" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
