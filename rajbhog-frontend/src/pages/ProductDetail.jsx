// src/pages/ProductDetail.jsx
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Leaf,
  Maximize2,
  MessageSquare,
  Package,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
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
import PageLoader from "../components/PageLoader";
import EmptyState from "../components/EmptyState";
import "../styles/UserPortal.css";

function Stars({ rating, size = 14 }) {
  const filled = Math.round(Number(rating) || 0);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          fill={i <= filled ? "#f4c430" : "none"}
          stroke={i <= filled ? "#d4961a" : "#cbb9a3"}
          strokeWidth={1.6}
        />
      ))}
    </span>
  );
}

function fmtReviewDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState({
    slug: null,
    product: null,
    variants: [],
    related: [],
  });
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [reviewState, setReviewState] = useState({
    variantId: null,
    items: [],
  });

  const pageLoading = Boolean(slug) && data.slug !== slug;
  const { product, variants, related } = data;
  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0] || null;
  const reviewsLoading =
    Boolean(selectedVariant?.id) &&
    reviewState.variantId !== selectedVariant.id;
  const reviews =
    reviewState.variantId === selectedVariant?.id ? reviewState.items : [];

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const prodRes = await getProductBySlug(slug);
        const productData = prodRes.data;

        const varRes = await getVariantsByProduct(productData.id);
        const activeVariants = (varRes.data || []).filter((v) => v.isActive);

        let others = [];
        if (productData.categorySlug) {
          try {
            const relRes = await getProductsByCategorySlug(
              productData.categorySlug,
            );
            others = (relRes.data || [])
              .filter((p) => p.slug !== slug)
              .slice(0, 4);
          } catch {
            /* related products are non-critical */
          }
        }

        if (active) {
          setData({
            slug,
            product: {
              ...productData,
              name: productData.name || activeVariants[0]?.productName,
            },
            variants: activeVariants,
            related: others,
          });
          setSelectedVariantId(activeVariants[0]?.id ?? null);
          setShowFullDesc(false);
        }
      } catch {
        toast.error("Failed to load product. Please try again.");
        if (active) {
          setData({ slug, product: null, variants: [], related: [] });
        }
      }
    }

    if (slug) load();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!selectedVariant?.id) return;
    let active = true;
    const vid = selectedVariant.id;

    getReviewsByVariant(vid)
      .then((res) => {
        if (active) setReviewState({ variantId: vid, items: res.data || [] });
      })
      .catch(() => {
        if (active) setReviewState({ variantId: vid, items: [] });
      });

    return () => {
      active = false;
    };
  }, [selectedVariant?.id]);

  useEffect(() => {
    if (!zoomOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [zoomOpen]);

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    try {
      setAdding(true);
      await addToCart({ productVariantId: selectedVariant.id, quantity: 1 });
      toast.success("Added to cart successfully");
    } catch {
      toast.error("Couldn't add to cart. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="rup-page">
        <PageLoader message="Loading product…" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="rup-page">
        <div className="rup-empty">
          <span className="rup-empty-ico">
            <Package size={26} />
          </span>
          <h3>Product Not Found</h3>
          <p>
            We couldn&apos;t find the product you&apos;re looking for. It may
            have been removed or the link may be incorrect.
          </p>
          <button
            type="button"
            className="rup-btn-primary"
            onClick={() => navigate("/user/categories")}
          >
            <ArrowLeft size={15} /> Browse Categories
          </button>
        </div>
      </div>
    );
  }

  const avgRating = reviews.length
    ? (
        reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
        reviews.length
      ).toFixed(1)
    : null;
  const desc = product.description || "";
  const hasMore = desc.length > 220;
  const isOutOfStock = selectedVariant ? selectedVariant.stock === 0 : false;

  return (
    <div className="rup-page">
      {/* Breadcrumb */}
      <div className="rup-crumb-bar">
        <button
          type="button"
          className="rup-btn-outline"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={15} /> Back
        </button>
        <nav className="rup-crumb" aria-label="Breadcrumb">
          <button type="button" onClick={() => navigate("/user/dashboard")}>
            Dashboard
          </button>
          <span>›</span>
          {product.categorySlug ? (
            <>
              <button
                type="button"
                onClick={() =>
                  navigate(`/user/category/${product.categorySlug}`)
                }
                style={{ textTransform: "capitalize" }}
              >
                {product.categoryName ||
                  product.categorySlug.replace(/-/g, " ")}
              </button>
              <span>›</span>
            </>
          ) : null}
          <span className="rup-crumb-cur">{product.name}</span>
        </nav>
      </div>

      {/* Main Split Showcase */}
      <div className="rup-pdp-grid">
        {/* LEFT: Pedestal Image Stage */}
        <div className="rup-pdp-stage-wrap">
          <div className="rup-pdp-stage">
            <div className="rup-pdp-pedestal">
              {product.imageUrl ? (
                <>
                  <img src={product.imageUrl} alt={product.name} />
                  <button
                    type="button"
                    className="rup-pdp-zoom-btn"
                    onClick={() => setZoomOpen(true)}
                  >
                    <Maximize2 size={13} /> Zoom
                  </button>
                </>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    color: "#a9948c",
                  }}
                >
                  <Package size={56} />
                  <span style={{ fontSize: "0.84rem", fontWeight: 600 }}>
                    No image available
                  </span>
                </div>
              )}
            </div>

            <div className="rup-trust-strip">
              <span>
                <ShieldCheck size={14} /> Quality Checked
              </span>
              <span>
                <Leaf size={14} /> 100% Pure
              </span>
              <span>
                <Truck size={14} /> Local Delivery
              </span>
              <span>
                <Clock size={14} /> Always Fresh
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: Product Details & Variant Selection */}
        <div className="rup-pdp-info">
          <div className="rup-pdp-head">
            <div>
              <p className="rup-pdp-cat">
                {product.categoryName || "RAJBHOG ESSENTIAL"}
              </p>
              <h1 className="rup-pdp-title">{product.name}</h1>
            </div>
            {avgRating && (
              <span className="rup-rating-pill">
                <Star size={13} fill="#f4c430" stroke="#d4961a" />
                {avgRating} ({reviews.length})
              </span>
            )}
          </div>

          <p style={{ fontSize: "0.84rem", color: "#766267" }}>
            Curated by <strong style={{ color: "#6d1431" }}>RAJBHOG</strong> ·
            Quality verified before doorstep delivery
          </p>

          {selectedVariant && (
            <div className="rup-pdp-price">
              <strong>₹{selectedVariant.price}</strong>
              <span>Inclusive of all taxes · Fair kirana pricing</span>
            </div>
          )}

          {/* Variants */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span
                className="rup-label"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Scale size={13} /> Select Pack Size
              </span>
              {selectedVariant && (
                <span
                  style={{
                    fontSize: "0.8rem",
                    fontWeight: 800,
                    color: "#4c0d21",
                  }}
                >
                  {selectedVariant.unit}
                </span>
              )}
            </div>

            <div className="rup-variant-grid">
              {variants.map((v) => {
                const active = selectedVariant?.id === v.id;
                const isOut = v.stock === 0;
                const isLow = v.stock > 0 && v.stock <= 5;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={isOut}
                    className={`rup-variant-tile ${active ? "is-active" : ""}`}
                    onClick={() => setSelectedVariantId(v.id)}
                  >
                    <span className="rup-variant-unit">{v.unit}</span>
                    <span className="rup-variant-price">₹{v.price}</span>
                    <span
                      className={`rup-variant-stock ${isOut ? "is-out" : isLow ? "is-low" : "is-in"}`}
                    >
                      {isOut
                        ? "Out of stock"
                        : isLow
                          ? `Only ${v.stock} left`
                          : "In stock"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {isOutOfStock && (
            <div className="rup-alert-note is-error">
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>This pack size is currently out of stock.</span>
            </div>
          )}

          {/* Actions */}
          <div className="rup-pdp-actions">
            <button
              type="button"
              className="rup-btn-primary"
              disabled={!selectedVariant || isOutOfStock || adding}
              onClick={handleAddToCart}
            >
              <ShoppingCart size={16} />
              {adding
                ? "Adding…"
                : isOutOfStock
                  ? "Out of Stock"
                  : selectedVariant
                    ? `Add to Cart · ₹${selectedVariant.price}`
                    : "Add to Cart"}
            </button>
            <button
              type="button"
              className="rup-btn-outline"
              onClick={() => navigate("/user/cart")}
            >
              Proceed to Cart <ArrowRight size={15} />
            </button>
          </div>

          {/* Description */}
          {desc && (
            <div className="rup-desc-box">
              <span
                className="rup-label"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Info size={13} /> About this Product
              </span>
              <p className="rup-desc-text">
                {showFullDesc || !hasMore ? desc : `${desc.slice(0, 220)}…`}
              </p>
              {hasMore && (
                <button
                  type="button"
                  className="rup-desc-toggle"
                  onClick={() => setShowFullDesc((v) => !v)}
                >
                  {showFullDesc ? (
                    <>
                      <ChevronUp size={14} /> Show less
                    </>
                  ) : (
                    <>
                      <ChevronDown size={14} /> Read more
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="rup-panel">
        <div className="rup-section-head">
          <div className="rup-section-title">
            <span className="rup-section-ico">
              <MessageSquare size={18} />
            </span>
            <h2>
              Customer Reviews
              {selectedVariant ? ` · ${selectedVariant.unit}` : ""}
            </h2>
          </div>
          {avgRating && (
            <span className="rup-rating-pill">
              <Star size={13} fill="#f4c430" stroke="#d4961a" />
              {avgRating} average · {reviews.length}{" "}
              {reviews.length === 1 ? "review" : "reviews"}
            </span>
          )}
        </div>

        {reviewsLoading ? (
          <PageLoader compact message="Loading reviews…" />
        ) : reviews.length === 0 ? (
          <EmptyState
            compact
            icon={MessageSquare}
            title="No reviews yet for this pack size"
            description="Reviews are verified from delivered orders. Once your order arrives, share your feedback from My Orders."
            primaryAction={{
              label: "Go to My Orders",
              onClick: () => navigate("/user/orders"),
            }}
          />
        ) : (
          <div className="rup-review-grid">
            {reviews.map((r, i) => (
              <article key={r.id ?? i} className="rup-review-card">
                <div className="rup-review-head">
                  <div>
                    <p className="rup-review-author">
                      {r.userName || r.customerName || "Verified Customer"}
                    </p>
                    {r.createdAt && (
                      <p className="rup-review-date">
                        {fmtReviewDate(r.createdAt)}
                      </p>
                    )}
                  </div>
                  <Stars rating={r.rating} size={13} />
                </div>
                {r.comment && <p className="rup-review-comment">{r.comment}</p>}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="rup-panel">
          <div className="rup-section-head">
            <div className="rup-section-title">
              <span className="rup-section-ico">
                <Sparkles size={18} />
              </span>
              <h2>You May Also Like</h2>
            </div>
            {product.categorySlug && (
              <button
                type="button"
                className="rup-link-btn"
                onClick={() =>
                  navigate(`/user/category/${product.categorySlug}`)
                }
              >
                See all <ArrowRight size={13} />
              </button>
            )}
          </div>

          <div className="rup-prod-grid">
            {related.map((rp) => (
              <article
                key={rp.id}
                className="rup-prod-card"
                onClick={() => navigate(`/user/product/${rp.slug}`)}
              >
                <div className="rup-prod-media">
                  <span className="rup-prod-tag">
                    <Tag size={9} /> RAJBHOG
                  </span>
                  {rp.imageUrl ? (
                    <img src={rp.imageUrl} alt={rp.name} loading="lazy" />
                  ) : (
                    <span className="rup-prod-ph">
                      <Package size={40} />
                    </span>
                  )}
                </div>
                <div className="rup-prod-body">
                  <h3 className="rup-prod-name">{rp.name}</h3>
                  {rp.description && (
                    <p className="rup-prod-desc">{rp.description}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Spacer for mobile sticky bar */}
      <div className="rup-pdp-spacer" />

      {/* Mobile Sticky Bottom Action Bar */}
      {selectedVariant && (
        <div className="rup-sticky-bar">
          <div>
            <strong>₹{selectedVariant.price}</strong>
            <small>{selectedVariant.unit}</small>
          </div>
          <button
            type="button"
            className="rup-btn-gold"
            disabled={isOutOfStock || adding}
            onClick={handleAddToCart}
          >
            <ShoppingCart size={15} />
            {adding
              ? "Adding…"
              : isOutOfStock
                ? "Out of Stock"
                : "Add to Cart"}
          </button>
        </div>
      )}

      {/* Image Zoom Lightbox */}
      {zoomOpen && product.imageUrl && (
        <div
          className="rmd-backdrop"
          onClick={() => setZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Zoomed view of ${product.name}`}
        >
          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 12,
              maxWidth: "min(92vw, 760px)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="rmd-close"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoom"
              style={{ alignSelf: "flex-end" }}
            >
              <X size={16} />
            </button>
            <img
              src={product.imageUrl}
              alt={product.name}
              className="rup-lightbox-img"
            />
          </div>
        </div>
      )}
    </div>
  );
}
