// src/pages/PublicProductDetail.jsx
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Leaf,
  MessageSquare,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from "lucide-react";
import { getProductBySlug } from "../api/public/productApi";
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
          fill={i <= Math.floor(rating) ? "#d99a18" : "none"}
          color={i <= Math.floor(rating) ? "#d99a18" : "#d8c5b4"}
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

export default function PublicProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [state, setState] = useState({
    slug: null,
    product: null,
    variants: [],
  });
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [reviewsState, setReviewsState] = useState({
    variantId: null,
    items: [],
  });
  const [quantity, setQuantity] = useState(1);
  const [showFullDesc, setShowFullDesc] = useState(false);

  const loading = Boolean(slug) && state.slug !== slug;
  const product = state.slug === slug ? state.product : null;
  const variants = state.slug === slug ? state.variants : [];
  const activeVariantId = selectedVariant?.id ?? null;
  const reviewsLoading =
    Boolean(activeVariantId) && reviewsState.variantId !== activeVariantId;
  const reviews =
    reviewsState.variantId === activeVariantId ? reviewsState.items : [];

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
        setShowFullDesc(false);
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

  const discount =
    product?.originalPrice && selectedVariant?.price
      ? Math.max(
          0,
          Math.round(
            ((product.originalPrice - selectedVariant.price) /
              product.originalPrice) *
              100
          )
        )
      : 0;

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : 0;

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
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
      await addToCart({
        productId: product.id,
        variantId: selectedVariant.id,
        quantity,
      });
      toast.success("Added to cart");
    } catch {
      toast.error("Failed to add item to cart");
    }
  };

  const desc = product?.description || "";
  const descPreview = desc.slice(0, 220);
  const hasMoreDesc = desc.length > 220;

  return (
    <div className="rbpd-root">
      <Navbar />

      <main className="rbpd-page">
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
                This product may be unavailable or the link may have changed.
              </p>
              <Link to="/" className="rbpd-btn-primary">
                <span>Explore Store</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <>
              {/* Breadcrumb bar */}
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
                  <span>Products</span>
                  <span aria-hidden="true">›</span>
                  <span className="rbpd-crumb-cur">{product.name}</span>
                </nav>
              </div>

              {/* Main 2-column showcase */}
              <div className="rbpd-main">
                {/* LEFT — Image + trust strip */}
                <div className="rbpd-media-col">
                  <div className="rbpd-img-card">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="rbpd-img"
                      />
                    ) : (
                      <div className="rbpd-no-img">
                        <Package size={52} />
                        <span>No image available</span>
                      </div>
                    )}
                    <span className="rbpd-brand-pill">RAJBHOG</span>
                  </div>

                  {reviews.length > 0 && (
                    <div className="rbpd-rating-banner">
                      <span className="rbpd-rating-big">{avgRating}</span>
                      <div>
                        <StarRow rating={Number(avgRating)} size={15} />
                        <p>
                          {reviews.length}{" "}
                          {reviews.length === 1 ? "review" : "reviews"}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="rbpd-trust-grid">
                    <div>
                      <span className="rbpd-trust-icon">
                        <ShieldCheck size={15} />
                      </span>
                      <span>Quality Assured</span>
                    </div>
                    <div>
                      <span className="rbpd-trust-icon">
                        <Truck size={15} />
                      </span>
                      <span>Doorstep Delivery</span>
                    </div>
                    <div>
                      <span className="rbpd-trust-icon">
                        <Clock size={15} />
                      </span>
                      <span>Fresh Stock</span>
                    </div>
                    <div>
                      <span className="rbpd-trust-icon">
                        <Leaf size={15} />
                      </span>
                      <span>100% Pure</span>
                    </div>
                  </div>
                </div>

                {/* RIGHT — Details, variants, actions */}
                <div className="rbpd-info-col">
                  <div className="rbpd-card">
                    <span className="rbpd-eyebrow">RAJBHOG Collection</span>
                    <h1 className="rbpd-title">{product.name}</h1>
                    <p className="rbpd-sub">
                      Handpicked for everyday Indian kitchens with honest kirana
                      pricing.
                    </p>

                    {selectedVariant && (
                      <div className="rbpd-price-block">
                        <div className="rbpd-price-row">
                          <span className="rbpd-price">
                            ₹{selectedVariant.price}
                          </span>
                          {product.originalPrice && discount > 0 && (
                            <span className="rbpd-mrp">
                              ₹{product.originalPrice}
                            </span>
                          )}
                          {discount > 0 && (
                            <span className="rbpd-discount">{discount}% OFF</span>
                          )}
                        </div>
                        <span className="rbpd-tax-note">
                          Inclusive of all taxes
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Variant picker */}
                  {variants.length > 0 && (
                    <div className="rbpd-card">
                      <div className="rbpd-card-head">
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
                              <span className="rbpd-v-unit">{v.unit}</span>
                              <span className="rbpd-v-price">₹{v.price}</span>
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
                                  ? `Only ${v.stock} left`
                                  : "In stock"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quantity + actions */}
                  <div className="rbpd-card">
                    {selectedVariant && selectedVariant.stock > 0 && (
                      <div className="rbpd-qty-row">
                        <div>
                          <span className="rbpd-qty-label">Quantity</span>
                          <span className="rbpd-qty-hint">
                            {selectedVariant.stock} available
                          </span>
                        </div>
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
                    )}

                    <div className="rbpd-actions">
                      {selectedVariant?.stock === 0 ? (
                        <div className="rbpd-out-banner">
                          This pack size is currently out of stock
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="rbpd-btn-primary"
                          disabled={!selectedVariant}
                          onClick={handleAddToCart}
                        >
                          <ShoppingCart size={17} />
                          <span>Add to Cart</span>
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
                  </div>

                  {/* Description */}
                  {desc && (
                    <div className="rbpd-card">
                      <div className="rbpd-card-head">
                        <span>About this Product</span>
                      </div>
                      <p className="rbpd-desc">
                        {showFullDesc ? desc : descPreview}
                        {hasMoreDesc && !showFullDesc && "…"}
                      </p>
                      {hasMoreDesc && (
                        <button
                          type="button"
                          className="rbpd-desc-toggle"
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

              {/* Reviews section */}
              <section className="rbpd-reviews" aria-label="Customer reviews">
                <div className="rbpd-reviews-head">
                  <h2>
                    <Star size={18} fill="#d99a18" color="#d99a18" />
                    <span>Customer Reviews</span>
                  </h2>
                  {reviews.length > 0 && (
                    <div className="rbpd-reviews-avg">
                      <strong>{avgRating}</strong>
                      <StarRow rating={Number(avgRating)} size={13} />
                      <span>
                        {reviews.length}{" "}
                        {reviews.length === 1 ? "review" : "reviews"}
                      </span>
                    </div>
                  )}
                </div>

                {reviewsLoading ? (
                  <p className="rbpd-reviews-muted">Loading reviews…</p>
                ) : reviews.length === 0 ? (
                  <div className="rbpd-reviews-empty">
                    <span className="rbpd-reviews-empty-icon">
                      <MessageSquare size={22} />
                    </span>
                    <h3>No reviews yet</h3>
                    <p>Be the first to share your experience after ordering.</p>
                  </div>
                ) : (
                  <div className="rbpd-reviews-list">
                    {reviews.map((r) => (
                      <div key={r.id} className="rbpd-review">
                        <span className="rbpd-avatar">
                          {getInitials(r.userName)}
                        </span>
                        <div className="rbpd-review-body">
                          <div className="rbpd-review-top">
                            <strong>{r.userName || "Customer"}</strong>
                            <span>{formatDate(r.createdAt)}</span>
                          </div>
                          <StarRow rating={r.rating} size={12} />
                          <p>
                            {r.comment
                              ? `"${r.comment}"`
                              : "No comment provided."}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
