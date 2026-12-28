// src/pages/CategoryProducts.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  Layers,
  LayoutGrid,
  List,
  Package,
  Search,
  ShoppingBag,
  Tag,
  X,
} from "lucide-react";

import { getCategories } from "../api/public/categoryApi";
import { getProductsByCategory } from "../api/public/productApi";
import PageLoader from "../components/PageLoader";
import { useDebounce } from "../hooks/useDebounce";
import "../styles/UserPortal.css";

const SORT_OPTIONS = [
  { key: "default", label: "Featured" },
  { key: "az", label: "A → Z" },
  { key: "za", label: "Z → A" },
];

export default function CategoryProducts() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [catalog, setCatalog] = useState({
    slug: null,
    categoryName: "",
    products: [],
  });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [sort, setSort] = useState("default");
  const [viewMode, setViewMode] = useState("grid");

  const loading = Boolean(slug) && catalog.slug !== slug;
  const { categoryName, products } = catalog;

  useEffect(() => {
    let active = true;
    const fallbackName = (slug || "").replace(/-/g, " ");

    async function load() {
      try {
        const catRes = await getCategories();
        const category = (catRes.data || []).find((c) => c.slug === slug);

        if (!category) {
          if (active) {
            setCatalog({ slug, categoryName: fallbackName, products: [] });
          }
          return;
        }

        const prodRes = await getProductsByCategory(category.id);
        if (active) {
          setCatalog({
            slug,
            categoryName: category.name,
            products: prodRes.data || [],
          });
        }
      } catch {
        if (active) {
          setCatalog({ slug, categoryName: fallbackName, products: [] });
        }
      }
    }

    if (slug) load();
    return () => {
      active = false;
    };
  }, [slug]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (debouncedSearch.trim()) {
      const kw = debouncedSearch.toLowerCase();
      list = list.filter(
        (p) =>
          (p.name || "").toLowerCase().includes(kw) ||
          (p.description || "").toLowerCase().includes(kw),
      );
    }
    if (sort === "az") list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "za") list.sort((a, b) => b.name.localeCompare(a.name));
    return list;
  }, [products, debouncedSearch, sort]);

  if (loading) {
    return (
      <div className="rup-page">
        <PageLoader message="Loading products…" />
      </div>
    );
  }

  return (
    <div className="rup-page">
      {/* Breadcrumb */}
      <div className="rup-crumb-bar">
        <button
          type="button"
          className="rup-btn-outline"
          onClick={() => navigate("/user/categories")}
        >
          <ArrowLeft size={15} /> All Categories
        </button>
        <nav className="rup-crumb" aria-label="Breadcrumb">
          <button type="button" onClick={() => navigate("/user/dashboard")}>
            Dashboard
          </button>
          <span>›</span>
          <button type="button" onClick={() => navigate("/user/categories")}>
            Categories
          </button>
          <span>›</span>
          <span
            className="rup-crumb-cur"
            style={{ textTransform: "capitalize" }}
          >
            {categoryName}
          </span>
        </nav>
      </div>

      {/* Hero */}
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Tag size={12} /> Category Collection
          </span>
          <h1 className="rup-title" style={{ textTransform: "capitalize" }}>
            {categoryName}
          </h1>
          <p className="rup-sub">
            Freshly stocked essentials carefully selected for quality, purity,
            and fair neighbourhood pricing.
          </p>
        </div>
        <div className="rup-hero-actions">
          <span className="rup-btn-ghost" style={{ cursor: "default" }}>
            <ShoppingBag size={15} />
            {products.length} {products.length === 1 ? "Product" : "Products"}
          </span>
        </div>
      </section>

      {products.length === 0 ? (
        <div className="rup-empty">
          <span className="rup-empty-ico">
            <Package size={26} />
          </span>
          <h3>No Products Available Yet</h3>
          <p>
            We&apos;re updating the <strong>{categoryName}</strong> collection.
            Explore other fresh categories in the meantime.
          </p>
          <button
            type="button"
            className="rup-btn-primary"
            onClick={() => navigate("/user/categories")}
          >
            <Layers size={15} /> Browse All Categories
          </button>
        </div>
      ) : (
        <>
          {/* Toolbar */}
          <div className="rup-toolbar">
            <div className="rup-search">
              <Search size={16} className="rup-search-ico" />
              <input
                type="text"
                placeholder={`Search in ${categoryName}…`}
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

            <div className="rup-pills" role="group" aria-label="Sort products">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`rup-pill ${sort === opt.key ? "is-active" : ""}`}
                  onClick={() => setSort(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="rup-view-toggle">
              <button
                type="button"
                className={`rup-view-btn ${viewMode === "grid" ? "is-active" : ""}`}
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`rup-view-btn ${viewMode === "list" ? "is-active" : ""}`}
                onClick={() => setViewMode("list")}
                aria-label="List view"
              >
                <List size={16} />
              </button>
            </div>
          </div>

          <p style={{ fontSize: "0.82rem", color: "#766267", fontWeight: 600 }}>
            Showing <strong style={{ color: "#1e0d12" }}>{filtered.length}</strong>{" "}
            of {products.length} {products.length === 1 ? "product" : "products"}
          </p>

          {filtered.length === 0 ? (
            <div className="rup-empty">
              <span className="rup-empty-ico">
                <Search size={24} />
              </span>
              <h3>No matching products</h3>
              <p>
                No results for <strong>&ldquo;{search}&rdquo;</strong> in{" "}
                {categoryName}.
              </p>
              <button
                type="button"
                className="rup-btn-outline"
                onClick={() => setSearch("")}
              >
                <X size={14} /> Clear Search
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="rup-prod-grid">
              {filtered.map((p) => (
                <article
                  key={p.id}
                  className="rup-prod-card"
                  onClick={() => navigate(`/user/product/${p.slug}`)}
                >
                  <div className="rup-prod-media">
                    <span className="rup-prod-tag">
                      <Tag size={9} /> RAJBHOG
                    </span>
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} loading="lazy" />
                    ) : (
                      <span className="rup-prod-ph">
                        <Package size={44} />
                      </span>
                    )}
                  </div>
                  <div className="rup-prod-body">
                    <h3 className="rup-prod-name">{p.name}</h3>
                    {p.description && (
                      <p className="rup-prod-desc">{p.description}</p>
                    )}
                  </div>
                  <div className="rup-prod-foot">
                    <button
                      type="button"
                      className="rup-btn-primary"
                      style={{ width: "100%", minHeight: 38 }}
                    >
                      <Eye size={14} /> View Product
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rup-list">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  className="rup-row is-clickable"
                  onClick={() => navigate(`/user/product/${p.slug}`)}
                >
                  <div className="rup-prod-thumb">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} loading="lazy" />
                    ) : (
                      <Package size={24} color="#a9948c" />
                    )}
                  </div>
                  <div className="rup-row-main">
                    <p className="rup-row-title">{p.name}</p>
                    {p.description && (
                      <p className="rup-row-sub">
                        {p.description.length > 110
                          ? `${p.description.slice(0, 110)}…`
                          : p.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="rup-link-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/user/product/${p.slug}`);
                    }}
                  >
                    <Eye size={14} /> View
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
