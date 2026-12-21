// src/pages/PublicProductDetail.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ArrowRight,
  Check,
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
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  X,
} from "lucide-react";
import {
  getProductBySlug,
  getProductsByCategorySlug,
} from "../api/public/productApi";
import { getVariantsByProduct } from "../api/public/variantApi";
import { addToCart } from "../api/user/cartApi";
import { getReviewsByVariant } from "../api/user/reviewApi";
import Navbar from "../components/Navbar";
import "../styles/PublicProductDetail.css";

function StarRow({ rating, size = 14 }) {
  return (
    <span className="rbpd-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          fill={i <= Math.round(rating) ? "#d99a18" : "none"}
          color={i <= Math.round(rating) ? "#d99a18" : "#d8c5b4"}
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

  /* Fetch sibling related products from same category */
  const categorySlug = product?.categorySlug;
  const currentProductId = product?.id;
  useEffect(() => {
    if (!categorySlug) return;
    let active = true;

    getProductsByCategorySlug(categorySlug)
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res?.data) ? res.data : [];
        const siblings = items
          .filter((item) => item.id !== currentProductId && item.slug !== slug)
          .slice(0, 4);
        setRelated(siblings);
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
        /* User cancelled share sheet */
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
      title: "Quality & Freshness Promise",
      content:
        "Every item on RAJBHOG is sourced with careful checks for purity, authenticity, and freshness before it is packed at our local store in Nokha, Sasaram.",
    },
    {
      id: "delivery",
      title: "Delivery & Payment Details",
      content:
        "Local doorstep delivery across Nokha, Sasaram & nearby Rohtas areas. Pay securely with Razorpay (UPI, Cards, Net Banking) or Cash on Delivery. An instant PDF invoice is emailed on every order.",
    },
  ];

  const toggleAccordion = (id) =>
    setOpenAccordion((prev) => (prev === id ? null : id));

  return (
    <div className="rbpd-root">
      <Navbar />

      <main className="rbpd-page">
        <span className="rbpd-watermark" aria-hidden="true">
          RAJBHOG
        </span>

        <div className="rbpd-container">
          {loading ? (
            <div className="rbpd-skel-grid" aria-label="Loading product">
              <div className="rbpd-skel-img" />
              <div className="rbpd-skel-info">
                <div className="rbpd-skel-line rbpd-skel-line--sm" />
                <div className="rbpd-skel-line rbpd-skel-line--xl" />
                <div className="rbpd-skel-line rbpd-skel-line--md" />
                <div className="rbpd-skel-line rbpd-skel-line--box" />
                <div className="rbpd-skel-line rbpd-skel-line--btn" />
              </div>
            </div>
          ) : !product ? (
            <div className="rbpd-not-found">
              <div className="rbpd-not-found-icon">
                <Package size={36} />
              </div>
              <h1>Product not found</h1>
              <p>
                This item may be out of catalog or the link might have changed.
              </p>
              <Link to="/" className="rbpd-btn-primary">
                <span>Explore Store</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <>
              {/* Top navigation bar */}
              <div className="rbpd-topbar">
                <button
                  type="button"
                  className="rbpd-back-btn"
                  onClick={() => navigate(-1)}
                >
                  <ArrowLeft size={15} />
                  <span>Back</span>
                </button>

                <nav className="rbpd-breadcrumb" aria-label="Breadcrumb">
                  <Link to="/">Home</Link>
                  <span aria-hidden="true">›</span>
                  {product.categorySlug ? (
                    <Link to={`/products/${product.categorySlug}`}>
                      {product.categoryName || "Category"}
                    </Link>
                  ) : (
                    <span>Products</span>
                  )}
                  <span aria-hidden="true">›</span>
                  <span className="rbpd-crumb-cur">{product.name}</span>
                </nav>

                <button
                  type="button"
                  className="rbpd-share-btn"
                  onClick={handleShare}
                  aria-label="Share product"
                  title="Share product"
                >
                  <Share2 size={15} />
                  <span className="rbpd-share-label">Share</span>
                </button>
              </div>

              {/* Main 2-column showcase */}
              <div className="rbpd-main">
                {/* ── LEFT: Editorial Product Stage ── */}
                <div className="rbpd-media-col">
                  <div className="rbpd-img-stage">
                    <div className="rbpd-img-frame">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="rbpd-img"
                          onClick={() => setZoomOpen(true)}
                        />
                      ) : (
                        <div className="rbpd-no-img">
                          <Package size={56} />
                          <span>No image available</span>
                        </div>
                      )}

                      <span className="rbpd-brand-pill">RAJBHOG</span>

                      {discountPct > 0 && (
                        <span className="rbpd-save-badge">
                          Save {discountPct}%
                        </span>
                      )}

                      {product.imageUrl && (
                        <button
                          type="button"
                          className="rbpd-zoom-btn"
                          onClick={() => setZoomOpen(true)}
                          aria-label="Zoom product image"
                        >
                          <Maximize2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Desktop assurances */}
                  <div className="rbpd-assurances">
                    <div className="rbpd-assurance">
                      <span className="rbpd-assurance-icon">
                        <ShieldCheck size={16} />
                      </span>
                      <div>
                        <strong>Quality Verified</strong>
                        <span>Checked before dispatch</span>
                      </div>
                    </div>
                    <div className="rbpd-assurance">
                      <span className="rbpd-assurance-icon">
                        <Truck size={16} />
                      </span>
                      <div>
                        <strong>Local Delivery</strong>
                        <span>Nokha &amp; nearby Rohtas</span>
                      </div>
                    </div>
                    <div className="rbpd-assurance">
                      <span className="rbpd-assurance-icon">
                        <CreditCard size={16} />
                      </span>
                      <div>
                        <strong>Razorpay &amp; COD</strong>
                        <span>UPI, cards &amp; cash</span>
                      </div>
                    </div>
                    <div className="rbpd-assurance">
                      <span className="rbpd-assurance-icon">
                        <FileText size={16} />
                      </span>
                      <div>
                        <strong>PDF Invoice</strong>
                        <span>Emailed on every order</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── RIGHT: High-Converting Buy Box ── */}
                <div className="rbpd-info-col">
                  <div className="rbpd-card rbpd-buy-card">
                    <div className="rbpd-badge-row">
                      <span className="rbpd-eyebrow">
                        <Sparkles size={11} />
                        <span>{product.categoryName || "RAJBHOG Collection"}</span>
                      </span>

                      <span className={`rbpd-stock-pill is-${stockState}`}>
                        <span className="rbpd-stock-dot" aria-hidden="true" />
                        {stockState === "out"
                          ? "Out of Stock"
                          : stockState === "low"
                          ? `Only ${selectedVariant.stock} left`
                          : "In Stock"}
                      </span>
                    </div>

                    <h1 className="rbpd-title">{product.name}</h1>

                    {reviews.length > 0 && (
                      <div className="rbpd-inline-rating">
                        <StarRow rating={Number(avgRating)} size={14} />
                        <strong>{avgRating}</strong>
                        <span>
                          ({reviews.length}{" "}
                          {reviews.length === 1 ? "review" : "reviews"})
                        </span>
                      </div>
                    )}

                    <p className="rbpd-sub">
                      Pure, authentic everyday essential packed with care for
                      Indian households.
                    </p>

                    {/* Price panel */}
                    {selectedVariant && (
                      <div className="rbpd-price-panel">
                        <div className="rbpd-price-row">
                          <span className="rbpd-price">
                            ₹{formatCurrency(selectedVariant.price)}
                          </span>
                          {hasDiscount && (
                            <span className="rbpd-mrp">
                              ₹{formatCurrency(product.originalPrice)}
                            </span>
                          )}
                          {discountPct > 0 && (
                            <span className="rbpd-discount-chip">
                              {discountPct}% OFF
                            </span>
                          )}
                        </div>
                        <p className="rbpd-tax-note">
                          {hasDiscount
                            ? `You save ₹${formatCurrency(savings)} · Inclusive of all taxes`
                            : "Inclusive of all taxes · Fair kirana pricing"}
                        </p>
                      </div>
                    )}

                    {/* Variant Selector */}
                    {variants.length > 0 && (
                      <div className="rbpd-section">
                        <div className="rbpd-section-head">
                          <span>Select Pack Size</span>
                          {selectedVariant && (
                            <strong>{selectedVariant.unit}</strong>
                          )}
                        </div>
                        <div className="rbpd-variants">
                          {variants.map((v) => {
                            const isOut = v.stock === 0;
                            const isLow = v.stock > 0 && v.stock <= 5;
                            const active = selectedVariant?.id === v.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                disabled={isOut}
                                className={`rbpd-variant ${
                                  active ? "is-selected" : ""
                                } ${isOut ? "is-out" : ""}`}
                                onClick={() => handleSelectVariant(v)}
                              >
                                {active && (
                                  <span className="rbpd-v-check" aria-hidden="true">
                                    <Check size={11} />
                                  </span>
                                )}
                                <span className="rbpd-v-unit">{v.unit}</span>
                                <span className="rbpd-v-price">
                                  ₹{formatCurrency(v.price)}
                                </span>
                                <span
                                  className={`rbpd-v-stock ${
                                    isOut
                                      ? "is-out"
                                      : isLow
                                      ? "is-low"
                                      : "is-in"
                                  }`}
                                >
                                  {isOut
                                    ? "Out of stock"
                                    : isLow
                                    ? `${v.stock} left`
                                    : "Available"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Quantity + Subtotal */}
                    {selectedVariant && selectedVariant.stock > 0 && (
                      <div className="rbpd-qty-box">
                        <div className="rbpd-stepper-wrap">
                          <span className="rbpd-qty-label">Quantity</span>
                          <div className="rbpd-stepper">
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
                        </div>

                        <div className="rbpd-subtotal">
                          <span>Subtotal</span>
                          <strong>₹{formatCurrency(subtotal)}</strong>
                        </div>
                      </div>
                    )}

                    {/* Primary CTA Actions */}
                    <div className="rbpd-actions">
                      {selectedVariant?.stock === 0 ? (
                        <div className="rbpd-out-banner">
                          This pack size is currently out of stock
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="rbpd-btn-primary"
                          disabled={!selectedVariant || adding}
                          onClick={handleAddToCart}
                        >
                          <ShoppingCart size={17} />
                          <span>
                            {adding ? "Adding…" : "Add to Cart"}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="rbpd-btn-outline"
                        onClick={() => navigate("/user/cart")}
                      >
                        <span>View Cart</span>
                        <ArrowRight size={15} />
                      </button>
                    </div>

                    <div className="rbpd-pure-note">
                      <Leaf size={13} />
                      <span>
                        100% pure &amp; verified stock · OTP-protected checkout
                      </span>
                    </div>
                  </div>

                  {/* Modern Details Accordions */}
                  <div className="rbpd-accordions">
                    {accordionItems.map((item) => {
                      const isOpen = openAccordion === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`rbpd-acc-item ${isOpen ? "is-open" : ""}`}
                        >
                          <button
                            type="button"
                            className="rbpd-acc-trigger"
                            onClick={() => toggleAccordion(item.id)}
                            aria-expanded={isOpen}
                          >
                            <span>{item.title}</span>
                            <ChevronDown size={16} className="rbpd-acc-icon" />
                          </button>
                          <div className="rbpd-acc-panel" aria-hidden={!isOpen}>
                            <div className="rbpd-acc-inner">
                              <p>{item.content}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ── CUSTOMER REVIEWS ── */}
              <section className="rbpd-reviews" aria-label="Customer reviews">
                <div className="rbpd-reviews-head">
                  <div>
                    <span className="rbpd-reviews-eyebrow">
                      <Star size={12} fill="#d99a18" color="#d99a18" />
                      <span>Verified Feedback</span>
                    </span>
                    <h2>Customer Reviews</h2>
                  </div>
                </div>

                {reviewsLoading ? (
                  <p className="rbpd-reviews-muted">Loading reviews…</p>
                ) : reviews.length === 0 ? (
                  <div className="rbpd-reviews-empty">
                    <span className="rbpd-reviews-empty-icon">
                      <MessageSquare size={22} />
                    </span>
                    <h3>No reviews yet</h3>
                    <p>
                      Be the first customer to review this pack size after your
                      order is delivered.
                    </p>
                  </div>
                ) : (
                  <div className="rbpd-reviews-layout">
                    {/* Summary + bar breakdown */}
                    <div className="rbpd-reviews-summary">
                      <div className="rbpd-summary-score">
                        <strong>{avgRating}</strong>
                        <StarRow rating={Number(avgRating)} size={15} />
                        <span>
                          Based on {reviews.length}{" "}
                          {reviews.length === 1 ? "review" : "reviews"}
                        </span>
                      </div>

                      <div className="rbpd-breakdown">
                        {ratingBreakdown.map((row) => (
                          <div key={row.star} className="rbpd-bar-row">
                            <span className="rbpd-bar-label">{row.star}★</span>
                            <div className="rbpd-bar-track">
                              <div
                                className="rbpd-bar-fill"
                                style={{ width: `${row.pct}%` }}
                              />
                            </div>
                            <span className="rbpd-bar-count">{row.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Review cards */}
                    <div className="rbpd-reviews-list">
                      {reviews.map((r) => (
                        <article key={r.id} className="rbpd-review">
                          <div className="rbpd-review-top">
                            <span className="rbpd-avatar">
                              {getInitials(r.userName)}
                            </span>
                            <div className="rbpd-review-who">
                              <strong>{r.userName || "Customer"}</strong>
                              <span>{formatDate(r.createdAt)}</span>
                            </div>
                            <StarRow rating={r.rating} size={12} />
                          </div>
                          <p>
                            {r.comment
                              ? `"${r.comment}"`
                              : "Rated this product without a written comment."}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* ── RELATED PRODUCTS ── */}
              {related.length > 0 && (
                <section className="rbpd-related">
                  <div className="rbpd-related-head">
                    <div>
                      <span className="rbpd-reviews-eyebrow">
                        <Sparkles size={12} />
                        <span>You may also like</span>
                      </span>
                      <h2>
                        More in <em>{product.categoryName || "this aisle"}</em>
                      </h2>
                    </div>
                    {product.categorySlug && (
                      <Link
                        to={`/products/${product.categorySlug}`}
                        className="rbpd-related-all"
                      >
                        <span>View all</span>
                        <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>

                  <div className="rbpd-related-grid">
                    {related.map((item) => (
                      <button
                        key={item.id ?? item.slug}
                        type="button"
                        className="rbpd-rel-card"
                        onClick={() => navigate(`/product/${item.slug}`)}
                      >
                        <div className="rbpd-rel-media">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              loading="lazy"
                            />
                          ) : (
                            <div className="rbpd-rel-empty">
                              <Package size={28} />
                            </div>
                          )}
                        </div>
                        <div className="rbpd-rel-body">
                          <h3>{item.name}</h3>
                          <span>
                            View <ArrowRight size={12} />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      {!loading && product && selectedVariant && (
        <div className="rbpd-sticky-bar">
          <div className="rbpd-sticky-price">
            <span className="rbpd-sticky-unit">{selectedVariant.unit}</span>
            <strong>₹{formatCurrency(subtotal)}</strong>
          </div>
          {selectedVariant.stock === 0 ? (
            <button type="button" className="rbpd-sticky-btn is-disabled" disabled>
              Out of Stock
            </button>
          ) : (
            <button
              type="button"
              className="rbpd-sticky-btn"
              disabled={adding}
              onClick={handleAddToCart}
            >
              <ShoppingCart size={16} />
              <span>{adding ? "Adding…" : "Add to Cart"}</span>
            </button>
          )}
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {zoomOpen && product?.imageUrl && (
        <div
          className="rbpd-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            className="rbpd-lightbox-close"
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
