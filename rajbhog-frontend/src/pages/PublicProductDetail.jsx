// src/pages/PublicProductDetail.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  CreditCard,
  FileText,
  Leaf,
  Maximize2,
  MessageSquare,
  Minus,
  Package,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import {
  getProductBySlug,
  getProductsByCategorySlug,
} from "../api/public/productApi";
import { getVariantsByProduct } from "../api/public/variantApi";
import { addToCart } from "../api/user/cartApi";
import PageLoader from "../components/PageLoader";
import { getReviewsByVariant } from "../api/user/reviewApi";
import { usePageSeo } from "../utils/usePageSeo";
import Navbar from "../components/Navbar";
import "../styles/PublicProductDetail.css";

function StarRow({ rating, size = 14 }) {
  return (
    <span className="pdp-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          fill={i <= Math.round(rating) ? "#c88f19" : "none"}
          color={i <= Math.round(rating) ? "#c88f19" : "#d9c8b6"}
          strokeWidth={1.6}
        />
      ))}
    </span>
  );
}

function getInitials(name = "") {
  const parts = (name || "").trim().split(" ").filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(str) {
  if (!str) return "";
  return new Date(str).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(val) {
  const n = Number(val);
  if (Number.isNaN(n)) return val;
  return n.toLocaleString("en-IN");
}

export default function PublicProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [state, setState] = useState({
    slug: null,
    product: null,
    variants: [],
  });
  const [related, setRelated] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [reviewsState, setReviewsState] = useState({
    variantId: null,
    items: [],
  });
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [openAccordion, setOpenAccordion] = useState("about");
  const [zoomOpen, setZoomOpen] = useState(false);

  const loading = Boolean(slug) && state.slug !== slug;
  const product = state.slug === slug ? state.product : null;
  const variants = state.slug === slug ? state.variants : [];
  const activeVariantId = selectedVariant?.id ?? null;
  const reviewsLoading =
    Boolean(activeVariantId) && reviewsState.variantId !== activeVariantId;

  const productJsonLd = useMemo(() => {
    if (!product) return null;
    const activeVariant = selectedVariant || variants[0] || null;
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description:
        product.description ||
        `Buy ${product.name} online from RAJBHOG, Nokha's trusted neighbourhood kirana store.`,
      image: product.imageUrl || "https://rajbhog-store.netlify.app/email/user-welcome-banner.jpg",
      brand: { "@type": "Brand", name: "RAJBHOG" },
      ...(activeVariant?.price != null
        ? {
            offers: {
              "@type": "Offer",
              priceCurrency: "INR",
              price: String(activeVariant.price),
              availability:
                activeVariant.stock > 0
                  ? "https://schema.org/InStock"
                  : "https://schema.org/OutOfStock",
              url: `https://rajbhog-store.netlify.app/product/${slug}`,
            },
          }
        : {}),
    };
  }, [product, selectedVariant, variants, slug]);

  usePageSeo({
    title: product ? `${product.name} — Buy Online | RAJBHOG` : "Product Details | RAJBHOG",
    description:
      product?.description ||
      "Quality-checked Indian groceries and kitchen staples delivered same-day in Nokha & Sasaram.",
    path: `/product/${slug}`,
    jsonLd: productJsonLd,
  });
  const reviews = useMemo(
    () => (reviewsState.variantId === activeVariantId ? reviewsState.items : []),
    [reviewsState, activeVariantId]
  );

  /* Fetch product & active variants */
  useEffect(() => {
    if (!slug) return;
    let active = true;
    let fetchedProduct = null;

    getProductBySlug(slug)
      .then((res) => {
        fetchedProduct = res.data;
        return getVariantsByProduct(fetchedProduct.id);
      })
      .then((res) => {
        if (!active) return;
        const activeVariants = (res.data || []).filter((v) => v.isActive);
        const firstAvailable = activeVariants.find((v) => v.stock > 0);
        setState({ slug, product: fetchedProduct, variants: activeVariants });
        setSelectedVariant(firstAvailable || activeVariants[0] || null);
        setQuantity(1);
        setOpenAccordion("about");
        setZoomOpen(false);
      })
      .catch((err) => {
        console.error("Failed to load product", err);
        if (active) setState({ slug, product: null, variants: [] });
      });

    window.scrollTo({ top: 0, behavior: "smooth" });
    return () => {
      active = false;
    };
  }, [slug]);

  /* Fetch related products from same category */
  const categorySlug = product?.categorySlug;
  const currentProductId = product?.id;
  useEffect(() => {
    if (!categorySlug) return;
    let active = true;

    getProductsByCategorySlug(categorySlug)
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res?.data) ? res.data : [];
        setRelated(
          items
            .filter((item) => item.id !== currentProductId && item.slug !== slug)
            .slice(0, 4)
        );
      })
      .catch(() => {
        if (active) setRelated([]);
      });

    return () => {
      active = false;
    };
  }, [categorySlug, currentProductId, slug]);

  /* Fetch reviews for selected variant */
  useEffect(() => {
    if (!activeVariantId) return;
    let active = true;

    getReviewsByVariant(activeVariantId)
      .then((res) => {
        if (active) {
          setReviewsState({
            variantId: activeVariantId,
            items: Array.isArray(res?.data) ? res.data : [],
          });
        }
      })
      .catch(() => {
        if (active) setReviewsState({ variantId: activeVariantId, items: [] });
      });

    return () => {
      active = false;
    };
  }, [activeVariantId]);

  /* Close image zoom modal on Escape */
  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomOpen]);

  const handleSelectVariant = (v) => {
    if (v.stock === 0) return;
    setSelectedVariant(v);
    setQuantity(1);
  };

  const handleQuantityChange = (nextQty) => {
    if (selectedVariant && nextQty >= 1 && nextQty <= selectedVariant.stock) {
      setQuantity(nextQty);
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: product?.name || "RAJBHOG",
      text: `Check out ${product?.name} on RAJBHOG`,
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        /* user cancelled */
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Product link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant || selectedVariant.stock === 0) return;
    const token = localStorage.getItem("token");
    const isLoggedIn = token && token !== "undefined" && token !== "null";

    if (!isLoggedIn) {
      localStorage.setItem(
        "pendingCart",
        JSON.stringify({ productVariantId: selectedVariant.id, quantity })
      );
      toast.error("Please sign in to add items to your cart");
      navigate("/login", { state: { redirectTo: `/product/${slug}` } });
      return;
    }

    try {
      setAdding(true);
      await addToCart({
        productId: product.id,
        variantId: selectedVariant.id,
        quantity,
      });
      toast.success("Added to cart");
    } catch {
      toast.error("Failed to add item to cart");
    } finally {
      setAdding(false);
    }
  };

  /* Pricing & review computations */
  const hasDiscount =
    Boolean(product?.originalPrice && selectedVariant?.price) &&
    Number(product.originalPrice) > Number(selectedVariant.price);

  const savings = hasDiscount
    ? Number(product.originalPrice) - Number(selectedVariant.price)
    : 0;

  const discountPct = hasDiscount
    ? Math.round((savings / Number(product.originalPrice)) * 100)
    : 0;

  const subtotal = selectedVariant
    ? Number(selectedVariant.price) * quantity
    : 0;

  const avgRating = useMemo(() => {
    if (!reviews.length) return 0;
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const ratingBreakdown = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const star = Math.min(5, Math.max(1, Math.round(Number(r.rating || 0))));
      counts[star] += 1;
    });
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      pct: reviews.length ? Math.round((counts[star] / reviews.length) * 100) : 0,
    }));
  }, [reviews]);

  const stockState = !selectedVariant
    ? "out"
    : selectedVariant.stock === 0
    ? "out"
    : selectedVariant.stock <= 5
    ? "low"
    : "in";

  const accordionItems = [
    ...(product?.description
      ? [
          {
            id: "about",
            title: "About this Product",
            content: product.description,
          },
        ]
      : []),
    {
      id: "quality",
      title: "Purity & Quality Standards",
      content:
        "Every item at RAJBHOG is verified for freshness and authenticity before packing at our local store in Nokha, Sasaram — no compromises on everyday essentials your family uses.",
    },
    {
      id: "delivery",
      title: "Delivery, Payments & Invoice",
      content:
        "Local doorstep delivery across Nokha, Sasaram & nearby Rohtas areas. Pay securely with Razorpay (UPI, Google Pay, PhonePe, Cards, Net Banking) or Cash on Delivery. A detailed PDF invoice is emailed automatically with every order.",
    },
  ];

  const scrollToReviews = () => {
    document
      .getElementById("pdp-reviews")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="pdp-root">
      <Navbar />

      <main className="pdp-page">
        {loading ? (
          <PageLoader message="Loading product…" />
        ) : !product ? (
          <div className="pdp-not-found">
            <span className="pdp-nf-icon">
              <Package size={36} />
            </span>
            <h1>Product not found</h1>
            <p>
              This item may be out of catalog or the link may have changed.
            </p>
            <Link to="/" className="pdp-cta-btn pdp-cta-btn--inline">
              <span>Explore Store</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <>
            {/* ══════════ TWO-TONE EDITORIAL SPLIT HERO ══════════ */}
            <section className="pdp-hero">
              {/* LEFT: Warm Sandalwood Gallery Stage */}
              <div className="pdp-gallery">
                {/* Subtle editorial background watermark */}
                <span className="pdp-gallery-mark" aria-hidden="true">
                  RAJBHOG
                </span>

                {/* Desktop back link & Mobile floating controls */}
                <button
                  type="button"
                  className="pdp-float-btn pdp-float-btn--left"
                  onClick={() => navigate(-1)}
                  aria-label="Go back"
                >
                  <ArrowLeft size={18} />
                </button>
                <button
                  type="button"
                  className="pdp-float-btn pdp-float-btn--right"
                  onClick={handleShare}
                  aria-label="Share product"
                >
                  <Share2 size={17} />
                </button>

                <button
                  type="button"
                  className="pdp-desk-back"
                  onClick={() => navigate(-1)}
                >
                  <ArrowLeft size={15} />
                  <span>Back</span>
                </button>

                <div className="pdp-gallery-inner">
                  <div className="pdp-pedestal">
                    <div className="pdp-photo-meta">
                      <span className="pdp-seal">
                        {product.categoryName || "RAJBHOG"}
                      </span>
                      {discountPct > 0 && (
                        <span className="pdp-ribbon">{discountPct}% OFF</span>
                      )}
                    </div>

                    <div className="pdp-photo-wrap">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="pdp-photo"
                          onClick={() => setZoomOpen(true)}
                        />
                      ) : (
                        <div className="pdp-no-photo">
                          <Package size={56} />
                          <span>No image available</span>
                        </div>
                      )}
                    </div>

                    {product.imageUrl && (
                      <div className="pdp-photo-foot">
                        <span className="pdp-photo-hint">
                          Click image to view full size
                        </span>
                        <button
                          type="button"
                          className="pdp-zoom-pill"
                          onClick={() => setZoomOpen(true)}
                          aria-label="Inspect product image"
                        >
                          <Maximize2 size={13} />
                          <span>Zoom</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Balanced 3-column assurance bar */}
                  <div className="pdp-gallery-foot">
                    <div className="pdp-gf-item">
                      <span className="pdp-gf-ico" aria-hidden="true">
                        <ShieldCheck size={15} />
                      </span>
                      <div>
                        <strong>Quality Checked</strong>
                        <span>Verified before pack</span>
                      </div>
                    </div>
                    <div className="pdp-gf-item">
                      <span className="pdp-gf-ico" aria-hidden="true">
                        <Leaf size={15} />
                      </span>
                      <div>
                        <strong>100% Pure</strong>
                        <span>Authentic stock</span>
                      </div>
                    </div>
                    <div className="pdp-gf-item">
                      <span className="pdp-gf-ico" aria-hidden="true">
                        <Truck size={15} />
                      </span>
                      <div>
                        <strong>Local Delivery</strong>
                        <span>Nokha &amp; nearby</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT: Clean Open Editorial Buy Column */}
              <div className="pdp-buy">
                <div className="pdp-buy-inner">
                  {/* Desktop breadcrumb */}
                  <nav className="pdp-crumb" aria-label="Breadcrumb">
                    <Link to="/">Home</Link>
                    <span aria-hidden="true">/</span>
                    {product.categorySlug ? (
                      <Link to={`/products/${product.categorySlug}`}>
                        {product.categoryName || "Category"}
                      </Link>
                    ) : (
                      <span>Products</span>
                    )}
                    <span aria-hidden="true">/</span>
                    <span className="pdp-crumb-now">{product.name}</span>
                  </nav>

                  {/* Category + Stock status */}
                  <div className="pdp-meta-row">
                    <span className="pdp-cat-label">
                      {product.categoryName || "RAJBHOG Collection"}
                    </span>
                    <span className={`pdp-stock is-${stockState}`}>
                      <span className="pdp-stock-dot" aria-hidden="true" />
                      {stockState === "out"
                        ? "Out of stock"
                        : stockState === "low"
                        ? `Only ${selectedVariant.stock} left`
                        : "In stock"}
                    </span>
                  </div>

                  {/* Editorial headline */}
                  <h1 className="pdp-title">{product.name}</h1>
                  <p className="pdp-origin">
                    Curated by <em>RAJBHOG</em> · Nokha, Bihar
                  </p>

                  {/* Inline rating link */}
                  {reviews.length > 0 && (
                    <button
                      type="button"
                      className="pdp-rating-link"
                      onClick={scrollToReviews}
                    >
                      <StarRow rating={Number(avgRating)} size={14} />
                      <strong>{avgRating}</strong>
                      <span>
                        ({reviews.length}{" "}
                        {reviews.length === 1 ? "review" : "reviews"})
                      </span>
                    </button>
                  )}

                  {/* Clean price row */}
                  {selectedVariant && (
                    <div className="pdp-price-wrap">
                      <div className="pdp-price-line">
                        <span className="pdp-price">
                          ₹{formatCurrency(selectedVariant.price)}
                        </span>
                        {hasDiscount && (
                          <span className="pdp-mrp">
                            ₹{formatCurrency(product.originalPrice)}
                          </span>
                        )}
                        {discountPct > 0 && (
                          <span className="pdp-save-tag">
                            Save ₹{formatCurrency(savings)}
                          </span>
                        )}
                      </div>
                      <p className="pdp-tax">
                        Inclusive of all taxes · Fair kirana pricing
                      </p>
                    </div>
                  )}

                  <hr className="pdp-rule" />

                  {/* Variant selection */}
                  {variants.length > 0 && (
                    <div className="pdp-block">
                      <div className="pdp-block-head">
                        <span>Pack Size</span>
                        {selectedVariant && (
                          <strong>{selectedVariant.unit}</strong>
                        )}
                      </div>
                      <div className="pdp-size-grid">
                        {variants.map((v) => {
                          const isOut = v.stock === 0;
                          const isActive = selectedVariant?.id === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              disabled={isOut}
                              className={`pdp-size ${
                                isActive ? "is-active" : ""
                              } ${isOut ? "is-out" : ""}`}
                              onClick={() => handleSelectVariant(v)}
                            >
                              <span className="pdp-size-unit">{v.unit}</span>
                              <span className="pdp-size-price">
                                {isOut
                                  ? "Sold out"
                                  : `₹${formatCurrency(v.price)}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Inline Stepper + Smart Subtotal CTA */}
                  <div className="pdp-action-row">
                    {selectedVariant && selectedVariant.stock > 0 && (
                      <div className="pdp-stepper" aria-label="Quantity">
                        <button
                          type="button"
                          disabled={quantity <= 1}
                          onClick={() => handleQuantityChange(quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={15} />
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          disabled={quantity >= selectedVariant.stock}
                          onClick={() => handleQuantityChange(quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    )}

                    {selectedVariant?.stock === 0 ? (
                      <div className="pdp-soldout">
                        Currently out of stock
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="pdp-cta-btn"
                        disabled={!selectedVariant || adding}
                        onClick={handleAddToCart}
                      >
                        <ShoppingBag size={17} />
                        <span>
                          {adding
                            ? "Adding…"
                            : selectedVariant
                            ? `Add to Cart · ₹${formatCurrency(subtotal)}`
                            : "Add to Cart"}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Secondary utility links */}
                  <div className="pdp-sub-actions">
                    <button
                      type="button"
                      className="pdp-text-link"
                      onClick={() => navigate("/user/cart")}
                    >
                      <span>View Cart</span>
                      <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      className="pdp-text-link pdp-share-desktop"
                      onClick={handleShare}
                    >
                      <Share2 size={13} />
                      <span>Share product</span>
                    </button>
                  </div>

                  {/* Flush hairline accordions */}
                  <div className="pdp-accordions">
                    {accordionItems.map((item) => {
                      const isOpen = openAccordion === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`pdp-acc ${isOpen ? "is-open" : ""}`}
                        >
                          <button
                            type="button"
                            className="pdp-acc-btn"
                            onClick={() =>
                              setOpenAccordion((prev) =>
                                prev === item.id ? null : item.id
                              )
                            }
                            aria-expanded={isOpen}
                          >
                            <span>{item.title}</span>
                            <ChevronDown size={16} className="pdp-acc-chev" />
                          </button>
                          <div className="pdp-acc-panel" aria-hidden={!isOpen}>
                            <div className="pdp-acc-body">
                              <p>{item.content}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* ══════════ DARK ROYAL PROMISE BAND ══════════ */}
            <section className="pdp-promise" aria-label="Order assurances">
              <div className="pdp-container pdp-promise-inner">
                <p className="pdp-promise-quote">
                  “Packed fresh at our local store in Nokha —{" "}
                  <em>pure essentials, honest rates, zero compromises.</em>”
                </p>
                <div className="pdp-promise-items">
                  <span>
                    <CreditCard size={15} /> Razorpay UPI &amp; Cards
                  </span>
                  <span className="pdp-diamond" aria-hidden="true">◆</span>
                  <span>
                    <Wallet size={15} /> Cash on Delivery
                  </span>
                  <span className="pdp-diamond" aria-hidden="true">◆</span>
                  <span>
                    <FileText size={15} /> Instant PDF Invoice
                  </span>
                </div>
              </div>
            </section>

            {/* ══════════ EDITORIAL REVIEWS SPREAD ══════════ */}
            <section id="pdp-reviews" className="pdp-reviews-sec">
              <div className="pdp-container">
                <div className="pdp-sec-head">
                  <span className="pdp-sec-eyebrow">Customer Voices</span>
                  <h2>Reviews &amp; Ratings</h2>
                </div>

                {reviewsLoading ? (
                  <p className="pdp-muted">Loading reviews…</p>
                ) : reviews.length === 0 ? (
                  <div className="pdp-rev-empty">
                    <span className="pdp-rev-empty-ico">
                      <MessageSquare size={22} />
                    </span>
                    <div>
                      <h3>No reviews yet for this pack size</h3>
                      <p>
                        Be the first to share your thoughts once your order
                        arrives.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="pdp-rev-grid">
                    <div className="pdp-rev-summary">
                      <div className="pdp-rev-big">{avgRating}</div>
                      <StarRow rating={Number(avgRating)} size={16} />
                      <p className="pdp-rev-total">
                        From {reviews.length}{" "}
                        {reviews.length === 1 ? "review" : "reviews"}
                      </p>

                      <div className="pdp-bars">
                        {ratingBreakdown.map((row) => (
                          <div key={row.star} className="pdp-bar">
                            <span>{row.star}★</span>
                            <div className="pdp-bar-track">
                              <div
                                className="pdp-bar-fill"
                                style={{ width: `${row.pct}%` }}
                              />
                            </div>
                            <span className="pdp-bar-num">{row.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pdp-rev-list">
                      {reviews.map((r) => (
                        <article key={r.id} className="pdp-rev-row">
                          <div className="pdp-rev-head">
                            <span className="pdp-avatar">
                              {getInitials(r.userName)}
                            </span>
                            <div className="pdp-rev-author">
                              <strong>{r.userName || "Customer"}</strong>
                              <span>{formatDate(r.createdAt)}</span>
                            </div>
                            <StarRow rating={r.rating} size={13} />
                          </div>
                          <p>
                            {r.comment
                              ? `“${r.comment}”`
                              : "Rated this product without a written note."}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* ══════════ RELATED PRODUCTS ══════════ */}
            {related.length > 0 && (
              <section className="pdp-related-sec">
                <div className="pdp-container">
                  <div className="pdp-related-head">
                    <div>
                      <span className="pdp-sec-eyebrow">Complete Your Kitchen</span>
                      <h2>
                        More in <em>{product.categoryName || "this aisle"}</em>
                      </h2>
                    </div>
                    {product.categorySlug && (
                      <Link
                        to={`/products/${product.categorySlug}`}
                        className="pdp-all-link"
                      >
                        <span>View all</span>
                        <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>

                  <div className="pdp-rel-grid">
                    {related.map((item) => (
                      <button
                        key={item.id ?? item.slug}
                        type="button"
                        className="pdp-rel-card"
                        onClick={() => navigate(`/product/${item.slug}`)}
                      >
                        <div className="pdp-rel-img">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              loading="lazy"
                            />
                          ) : (
                            <span className="pdp-rel-fallback">
                              <Package size={28} />
                            </span>
                          )}
                        </div>
                        <div className="pdp-rel-meta">
                          <h3>{item.name}</h3>
                          <span>
                            View <ArrowRight size={12} />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* ══════════ MOBILE DARK ROYAL STICKY CART BAR ══════════ */}
      {!loading && product && selectedVariant && (
        <div className="pdp-mobile-bar">
          <div className="pdp-mb-info">
            <span className="pdp-mb-unit">{selectedVariant.unit}</span>
            <strong>₹{formatCurrency(subtotal)}</strong>
          </div>
          {selectedVariant.stock === 0 ? (
            <button type="button" className="pdp-mb-btn is-out" disabled>
              Out of Stock
            </button>
          ) : (
            <button
              type="button"
              className="pdp-mb-btn"
              disabled={adding}
              onClick={handleAddToCart}
            >
              <ShoppingBag size={16} />
              <span>{adding ? "Adding…" : "Add to Cart"}</span>
            </button>
          )}
        </div>
      )}

      {/* ══════════ FULLSCREEN LIGHTBOX ══════════ */}
      {zoomOpen && product?.imageUrl && (
        <div
          className="pdp-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            className="pdp-lb-close"
            onClick={() => setZoomOpen(false)}
            aria-label="Close image preview"
          >
            <X size={22} />
          </button>
          <img
            src={product.imageUrl}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
