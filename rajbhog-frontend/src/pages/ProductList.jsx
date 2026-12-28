// src/pages/ProductList.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  LayoutGrid,
  Leaf,
  List,
  Package,
  Search,
  ShoppingBasket,
  Sparkles,
  Star,
  Tag,
  X,
} from "lucide-react";
import { getProductsByCategorySlug } from "../api/public/productApi";
import { usePageSeo } from "../utils/usePageSeo";
import Navbar from "../components/Navbar";
import PageLoader from "../components/PageLoader";
import { useDebounce } from "../hooks/useDebounce";
import "../styles/ProductList.css";

/* ── Editorial hero & category imagery ── */
import heroEssentialsImg from "../assets/home/hero-essentials.webp";
import kitchenOilsImg from "../assets/home/kitchen-oils.webp";
import kitchenGrainsImg from "../assets/home/kitchen-grains.webp";
import kitchenSpicesImg from "../assets/home/kitchen-spices.webp";
import kitchenPantryImg from "../assets/home/kitchen-pantry.webp";
import pulsesThumb from "../assets/home/categories/pulses.webp";
import sugarThumb from "../assets/home/categories/sugar.webp";
import pujaThumb from "../assets/home/categories/puja.webp";
import instantFoodThumb from "../assets/home/categories/instant-food.webp";
import dairyThumb from "../assets/home/categories/dairy.webp";
import snacksThumb from "../assets/home/categories/snacks.webp";
import beveragesThumb from "../assets/home/categories/beverages.webp";
import chocolatesThumb from "../assets/home/categories/chocolates.webp";
import householdThumb from "../assets/home/categories/household.webp";
import saucesThumb from "../assets/home/categories/sauces.webp";

/* ── Category metadata & quick switcher ── */
const CATEGORY_META = {
  "edible-oils-ghee": {
    title: "Edible Oils & Ghee",
    tagline: "Pure cold-pressed oils & rich desi ghee, sourced with care.",
    banner: kitchenOilsImg,
  },
  "staples-grains": {
    title: "Staples & Grains",
    tagline: "Aged basmati rice, chakki atta & everyday staples for every home.",
    banner: kitchenGrainsImg,
  },
  "spices-masalas": {
    title: "Spices & Masalas",
    tagline: "Authentic whole spices & blends that bring every dish alive.",
    banner: kitchenSpicesImg,
  },
  "pulses-dals": {
    title: "Pulses & Dals",
    tagline: "Protein-rich dals & legumes for wholesome family meals.",
    banner: pulsesThumb,
  },
  "sugar-salt-sweeteners": {
    title: "Sugar, Salt & Sweeteners",
    tagline: "Everyday pantry essentials at honest kirana prices.",
    banner: sugarThumb,
  },
  "dairy-bakery": {
    title: "Dairy & Bakery",
    tagline: "Fresh morning picks crafted for soft, wholesome starts.",
    banner: dairyThumb,
  },
  "instant-food": {
    title: "Instant Food",
    tagline: "Quick, comforting meals ready in minutes.",
    banner: instantFoodThumb,
  },
  "dry-fruits-nuts": {
    title: "Dry Fruits & Nuts",
    tagline: "Nutritious, handpicked dry fruits for wholesome snacking.",
    banner: kitchenPantryImg,
  },
  "snacks-biscuits": {
    title: "Snacks & Namkeen",
    tagline: "Crispy, tasty chai-time treats the whole family loves.",
    banner: snacksThumb,
  },
  beverages: {
    title: "Beverages",
    tagline: "Tea, coffee & refreshing drinks for every mood.",
    banner: beveragesThumb,
  },
  "puja-essentials": {
    title: "Puja Essentials",
    tagline: "Daily pooja items delivered with purity and devotion.",
    banner: pujaThumb,
  },
  "baby-care": {
    title: "Baby Care",
    tagline: "Gentle, safe & trusted care products for your little one.",
    banner: heroEssentialsImg,
  },
  "personal-care": {
    title: "Personal Care",
    tagline: "Daily hygiene essentials for gentle everyday freshness.",
    banner: heroEssentialsImg,
  },
  "chocolates-confectionery": {
    title: "Chocolates & Sweets",
    tagline: "Sweet treats & confections to delight every taste bud.",
    banner: chocolatesThumb,
  },
  "household-essentials": {
    title: "Household Essentials",
    tagline: "Cleaning & daily home care picks in one place.",
    banner: householdThumb,
  },
  "sauces-spreads": {
    title: "Sauces & Spreads",
    tagline: "Chutneys, sauces & spreads that elevate every meal.",
    banner: saucesThumb,
  },
};

const QUICK_NAV_SLUGS = [
  { slug: "edible-oils-ghee", label: "Oils & Ghee" },
  { slug: "spices-masalas", label: "Spices" },
  { slug: "staples-grains", label: "Staples & Grains" },
  { slug: "pulses-dals", label: "Pulses & Dals" },
  { slug: "dry-fruits-nuts", label: "Dry Fruits" },
  { slug: "snacks-biscuits", label: "Snacks" },
  { slug: "beverages", label: "Beverages" },
  { slug: "dairy-bakery", label: "Dairy & Bakery" },
  { slug: "household-essentials", label: "Household" },
  { slug: "puja-essentials", label: "Puja" },
];

function slugToTitle(slug = "") {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

const TAGLINES = [
  "Pure & quality checked",
  "Trusted by families",
  "Fresh daily stock",
  "Handpicked pick",
  "Kirana favourite",
  "Honest everyday rate",
];

function getTagline(idx) {
  return TAGLINES[idx % TAGLINES.length];
}

export default function ProductList() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [catalog, setCatalog] = useState({ slug: null, items: [], error: false });
  const [searchState, setSearchState] = useState({ slug: null, value: "" });
  const [sort, setSort] = useState("");
  const [viewMode, setViewMode] = useState("grid");

  const loading = Boolean(slug) && catalog.slug !== slug;
  const products = useMemo(
    () => (catalog.slug === slug ? catalog.items : []),
    [catalog, slug]
  );
  const error = catalog.slug === slug ? catalog.error : false;
  const search = searchState.slug === slug ? searchState.value : "";
  const debouncedSearch = useDebounce(search, 300);

  const setSearch = (value) => setSearchState({ slug, value });

  useEffect(() => {
    if (!slug) return;
    let active = true;

    getProductsByCategorySlug(slug)
      .then((res) => {
        if (active) {
          setCatalog({
            slug,
            items: Array.isArray(res?.data) ? res.data : [],
            error: false,
          });
        }
      })
      .catch((err) => {
        console.error("Failed to load products", err);
        if (active) {
          setCatalog({ slug, items: [], error: true });
        }
      });

    window.scrollTo({ top: 0, behavior: "smooth" });
    return () => {
      active = false;
    };
  }, [slug]);

  const filtered = useMemo(() => {
    let list = [...products];

    if (debouncedSearch.trim()) {
      const kw = debouncedSearch.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(kw) ||
          (p.description || "").toLowerCase().includes(kw)
      );
    }

    if (sort === "az") list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    if (sort === "za") list.sort((a, b) => (b.name || "").localeCompare(a.name || ""));

    return list;
  }, [products, debouncedSearch, sort]);

  const meta = CATEGORY_META[slug];
  const title = meta?.title || slugToTitle(slug);
  const tagline =
    meta?.tagline || "Carefully selected products for your everyday needs.";
  const bannerImg = meta?.banner || heroEssentialsImg;
  const hasFilter = search.trim() !== "" || sort !== "";

  const categoryJsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${title} — RAJBHOG`,
      description: tagline,
      url: `https://rajbhog-store.netlify.app/products/${slug}`,
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://rajbhog-store.netlify.app/" },
          { "@type": "ListItem", position: 2, name: title, item: `https://rajbhog-store.netlify.app/products/${slug}` },
        ],
      },
    }),
    [title, tagline, slug]
  );

  usePageSeo({
    title: `${title} Online in Nokha | RAJBHOG`,
    description: `${tagline} Same-day local delivery within 10 km of Nokha, Sasaram.`,
    path: `/products/${slug}`,
    jsonLd: categoryJsonLd,
  });

  const clearFilters = () => {
    setSearch("");
    setSort("");
  };

  return (
    <div className="rbpl-root">
      <Navbar />

      <main className="rbpl-page">
        {/* ══════════ EDITORIAL CATEGORY HERO ══════════ */}
        <section className="rbpl-hero">
          <img src={bannerImg} alt={`${title} — RAJBHOG grocery aisle banner`} className="rbpl-hero-bg" />
          <div className="rbpl-hero-scrim" aria-hidden="true" />
          <span className="rbpl-hero-watermark" aria-hidden="true">
            {title.split(" ")[0].toUpperCase()}
          </span>

          <div className="rbpl-container rbpl-hero-inner">
            <nav className="rbpl-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">›</span>
              <Link to="/">Categories</Link>
              <span aria-hidden="true">›</span>
              <span className="rbpl-crumb-current">{title}</span>
            </nav>

            <span className="rbpl-eyebrow">
              <Sparkles size={11} />
              <span>RAJBHOG Collection</span>
            </span>

            <h1 className="rbpl-title">{title}</h1>
            <p className="rbpl-tagline">{tagline}</p>

            {!loading && !error && (
              <div className="rbpl-stats">
                <span className="rbpl-stat">
                  <ShoppingBasket size={14} />
                  <strong>{products.length}</strong>{" "}
                  {products.length === 1 ? "product" : "products"}
                </span>
                <span className="rbpl-stat-dot" aria-hidden="true" />
                <span className="rbpl-stat">
                  <CheckCircle2 size={14} />
                  Quality checked
                </span>
                <span className="rbpl-stat-dot" aria-hidden="true" />
                <span className="rbpl-stat">
                  <Leaf size={14} />
                  100% pure
                </span>
              </div>
            )}
          </div>
        </section>

        {/* ══════════ QUICK CATEGORY SWITCHER ══════════ */}
        <div className="rbpl-cats-bar" aria-label="Switch category">
          <div className="rbpl-container rbpl-cats-scroll">
            {QUICK_NAV_SLUGS.map((item) => {
              const active = item.slug === slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  className={`rbpl-cat-pill ${active ? "is-active" : ""}`}
                  onClick={() => navigate(`/products/${item.slug}`)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ══════════ CONTROLS TOOLBAR ══════════ */}
        <section className="rbpl-toolbar-section">
          <div className="rbpl-container">
            <div className="rbpl-toolbar">
              <div className="rbpl-search">
                <Search size={16} className="rbpl-search-icon" aria-hidden="true" />
                <input
                  type="text"
                  placeholder={`Search in ${title}…`}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search products"
                />
                {search && (
                  <button
                    type="button"
                    className="rbpl-search-clear"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="rbpl-toolbar-right">
                <div className="rbpl-sort">
                  <ArrowUpDown size={14} className="rbpl-sort-icon" aria-hidden="true" />
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Sort products"
                  >
                    <option value="">Sort: Default</option>
                    <option value="az">Name: A → Z</option>
                    <option value="za">Name: Z → A</option>
                  </select>
                </div>

                <div className="rbpl-view-toggle" role="group" aria-label="View layout">
                  <button
                    type="button"
                    className={`rbpl-view-btn ${viewMode === "grid" ? "is-on" : ""}`}
                    onClick={() => setViewMode("grid")}
                    aria-label="Grid view"
                    aria-pressed={viewMode === "grid"}
                  >
                    <LayoutGrid size={16} />
                  </button>
                  <button
                    type="button"
                    className={`rbpl-view-btn ${viewMode === "list" ? "is-on" : ""}`}
                    onClick={() => setViewMode("list")}
                    aria-label="List view"
                    aria-pressed={viewMode === "list"}
                  >
                    <List size={16} />
                  </button>
                </div>
              </div>
            </div>

            {!loading && !error && (
              <div className="rbpl-meta">
                <span className="rbpl-meta-count">
                  Showing <strong>{filtered.length}</strong> of {products.length}{" "}
                  {products.length === 1 ? "product" : "products"}
                </span>

                <div className="rbpl-meta-chips">
                  {hasFilter && (
                    <button
                      type="button"
                      className="rbpl-clear-chip"
                      onClick={clearFilters}
                    >
                      <span>Clear filters</span>
                      <X size={12} />
                    </button>
                  )}
                  <span className="rbpl-cat-tag">
                    <Tag size={11} />
                    <span>{title}</span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ══════════ PRODUCT RESULTS ══════════ */}
        <section className="rbpl-content">
          <div className="rbpl-container">
            {loading ? (
              <PageLoader message="Loading products…" />
            ) : error ? (
              <div className="rbpl-empty">
                <div className="rbpl-empty-icon rbpl-empty-icon--error">
                  <AlertCircle size={30} />
                </div>
                <h3>Couldn&apos;t load {title}</h3>
                <p>
                  We had trouble reaching the store catalog. Please try again in
                  a moment or browse another category.
                </p>
                <div className="rbpl-empty-actions">
                  <button
                    type="button"
                    className="rbpl-btn-primary"
                    onClick={() => window.location.reload()}
                  >
                    Try Again
                  </button>
                  <Link to="/" className="rbpl-btn-outline">
                    Go Home
                  </Link>
                </div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="rbpl-empty">
                <div className="rbpl-empty-icon">
                  {hasFilter ? <Search size={30} /> : <Package size={30} />}
                </div>
                <h3>
                  {hasFilter
                    ? "No products match your search"
                    : "No products listed yet"}
                </h3>
                <p>
                  {hasFilter
                    ? `We couldn't find anything matching "${search}" in ${title}. Try a shorter keyword or reset your filters.`
                    : `We're stocking up the ${title} aisle soon. Explore our other categories in the meantime.`}
                </p>
                <div className="rbpl-empty-actions">
                  {hasFilter ? (
                    <button
                      type="button"
                      className="rbpl-btn-primary"
                      onClick={clearFilters}
                    >
                      Clear Filters
                    </button>
                  ) : (
                    <Link to="/" className="rbpl-btn-primary">
                      Browse Other Categories
                    </Link>
                  )}
                </div>
              </div>
            ) : viewMode === "grid" ? (
              <div className="rbpl-grid">
                {filtered.map((product, idx) => (
                  <GridCard
                    key={product.id ?? product.slug}
                    product={product}
                    tagline={getTagline(idx)}
                    categoryTitle={title}
                    onNavigate={() => navigate(`/product/${product.slug}`)}
                  />
                ))}
              </div>
            ) : (
              <div className="rbpl-list">
                {filtered.map((product, idx) => (
                  <ListCard
                    key={product.id ?? product.slug}
                    product={product}
                    tagline={getTagline(idx)}
                    onNavigate={() => navigate(`/product/${product.slug}`)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

/* ── Grid Card ── */
function GridCard({ product, tagline, categoryTitle, onNavigate }) {
  return (
    <article
      className="rbpl-card"
      onClick={onNavigate}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onNavigate();
        }
      }}
    >
      <div className="rbpl-card-media">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="rbpl-card-img"
          />
        ) : (
          <div className="rbpl-no-img">
            <Package size={36} />
            <span>No image</span>
          </div>
        )}
        <span className="rbpl-card-pill">{categoryTitle}</span>
      </div>

      <div className="rbpl-card-body">
        <h3 className="rbpl-card-name">{product.name}</h3>
        <p className="rbpl-card-desc">
          {product.description || "Carefully curated daily essential from RAJBHOG."}
        </p>

        <div className="rbpl-card-badges">
          <span className="rbpl-badge rbpl-badge--brand">
            <Star size={10} /> RAJBHOG
          </span>
          <span className="rbpl-badge rbpl-badge--green">
            <Leaf size={10} /> Pure
          </span>
        </div>
      </div>

      <div className="rbpl-card-footer">
        <span className="rbpl-card-tag">{tagline}</span>
        <button
          type="button"
          className="rbpl-view-cta"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate();
          }}
        >
          <span>View</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </article>
  );
}

/* ── List Card ── */
function ListCard({ product, tagline, onNavigate }) {
  return (
    <article
      className="rbpl-lcard"
      onClick={onNavigate}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onNavigate();
        }
      }}
    >
      <div className="rbpl-lcard-media">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} loading="lazy" />
        ) : (
          <div className="rbpl-no-img">
            <Package size={28} />
          </div>
        )}
      </div>

      <div className="rbpl-lcard-body">
        <h3 className="rbpl-card-name">{product.name}</h3>
        {product.description && (
          <p className="rbpl-lcard-desc">{product.description}</p>
        )}
        <div className="rbpl-lcard-meta">
          <span className="rbpl-badge rbpl-badge--brand">
            <Star size={10} /> RAJBHOG
          </span>
          <span className="rbpl-badge rbpl-badge--green">
            <Leaf size={10} /> Pure
          </span>
          <span className="rbpl-card-tag">{tagline}</span>
        </div>
      </div>

      <div className="rbpl-lcard-action">
        <button
          type="button"
          className="rbpl-view-cta"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate();
          }}
        >
          <span>View</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </article>
  );
}
