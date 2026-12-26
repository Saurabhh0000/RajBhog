// src/pages/Home.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  ArrowUp,
  Award,
  BadgeCheck,
  Clock,
  CreditCard,
  Flame,
  Heart,
  HelpCircle,
  IndianRupee,
  Instagram,
  Facebook,
  Twitter,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  Zap,
} from "lucide-react";
import { getCategories } from "../api/public/categoryApi";
import { getProductsByCategorySlug } from "../api/public/productApi";
import { getVariantsByProduct } from "../api/public/variantApi";
import { addToCart } from "../api/user/cartApi";
import { fetchPublicStoreReviews } from "../api/storeReviewApi";
import {
  subscribeVisitorLead,
  trackVisitorVisitOnce,
} from "../api/public/visitorApi";
import Navbar from "../components/Navbar";
import PromoDiscountPopup from "../components/PromoDiscountPopup";
import "../styles/Home.css";

/* ── Editorial feature images ── */
import heroEssentialsImg from "../assets/home/hero-essentials.jpg";
import kitchenOilsImg from "../assets/home/kitchen-oils.jpg";
import kitchenGrainsImg from "../assets/home/kitchen-grains.jpg";
import kitchenSpicesImg from "../assets/home/kitchen-spices.jpg";
import kitchenPantryImg from "../assets/home/kitchen-pantry.jpg";

/* ── Optimized category thumbnails ── */
import spicesThumb from "../assets/home/categories/spices.jpg";
import pulsesThumb from "../assets/home/categories/pulses.jpg";
import oilsThumb from "../assets/home/categories/oils.jpg";
import sugarThumb from "../assets/home/categories/sugar.jpg";
import grainsThumb from "../assets/home/categories/grains.jpg";
import pujaThumb from "../assets/home/categories/puja.jpg";
import instantFoodThumb from "../assets/home/categories/instant-food.jpg";
import dairyThumb from "../assets/home/categories/dairy.jpg";
import dryFruitsThumb from "../assets/home/categories/dry-fruits.jpg";
import snacksThumb from "../assets/home/categories/snacks.jpg";
import beveragesThumb from "../assets/home/categories/beverages.jpg";
import babyCareThumb from "../assets/home/categories/baby-care.jpg";
import personalCareThumb from "../assets/home/categories/personal-care.jpg";
import chocolatesThumb from "../assets/home/categories/chocolates.jpg";
import householdThumb from "../assets/home/categories/household.jpg";
import saucesThumb from "../assets/home/categories/sauces.jpg";

/* ── Category catalog & filter groups ── */
const CATEGORY_GROUPS = [
  { id: "all", label: "All Essentials" },
  { id: "staples", label: "Kitchen Staples" },
  { id: "snacks", label: "Snacks & Drinks" },
  { id: "care", label: "Home & Care" },
];

const DEFAULT_CATEGORIES = [
  {
    title: "Edible Oils & Ghee",
    subtitle: "Pure & cold-pressed",
    image: oilsThumb,
    slug: "edible-oils-ghee",
    group: "staples",
    badge: "Popular",
  },
  {
    title: "Spices & Masalas",
    subtitle: "Authentic aromatic flavors",
    image: spicesThumb,
    slug: "spices-masalas",
    group: "staples",
    badge: "Fresh",
  },
  {
    title: "Staples & Grains",
    subtitle: "Rice, atta & daily essentials",
    image: grainsThumb,
    slug: "staples-grains",
    group: "staples",
  },
  {
    title: "Pulses & Dals",
    subtitle: "Protein-rich daily nutrition",
    image: pulsesThumb,
    slug: "pulses-dals",
    group: "staples",
  },
  {
    title: "Sugar, Salt & Sweeteners",
    subtitle: "Everyday pantry basics",
    image: sugarThumb,
    slug: "sugar-salt-sweeteners",
    group: "staples",
  },
  {
    title: "Dry Fruits & Nuts",
    subtitle: "Wholesome daily snacking",
    image: dryFruitsThumb,
    slug: "dry-fruits-nuts",
    group: "snacks",
    badge: "Premium",
  },
  {
    title: "Snacks & Namkeen",
    subtitle: "Crispy chai-time treats",
    image: snacksThumb,
    slug: "snacks-biscuits",
    group: "snacks",
  },
  {
    title: "Beverages",
    subtitle: "Tea, coffee & cold drinks",
    image: beveragesThumb,
    slug: "beverages",
    group: "snacks",
  },
  {
    title: "Dairy & Bakery",
    subtitle: "Fresh morning picks",
    image: dairyThumb,
    slug: "dairy-bakery",
    group: "staples",
  },
  {
    title: "Instant Food",
    subtitle: "Quick & comforting meals",
    image: instantFoodThumb,
    slug: "instant-food",
    group: "snacks",
  },
  {
    title: "Chocolates & Sweets",
    subtitle: "Rich treats & candies",
    image: chocolatesThumb,
    slug: "chocolates-confectionery",
    group: "snacks",
  },
  {
    title: "Sauces & Spreads",
    subtitle: "Chutneys, jams & dips",
    image: saucesThumb,
    slug: "sauces-spreads",
    group: "staples",
  },
  {
    title: "Household Essentials",
    subtitle: "Cleaning & home care",
    image: householdThumb,
    slug: "household-essentials",
    group: "care",
  },
  {
    title: "Puja Essentials",
    subtitle: "Diya, incense & rituals",
    image: pujaThumb,
    slug: "puja-essentials",
    group: "care",
  },
  {
    title: "Personal Care",
    subtitle: "Gentle daily hygiene",
    image: personalCareThumb,
    slug: "personal-care",
    group: "care",
    contain: true,
  },
  {
    title: "Baby Care",
    subtitle: "Safe & soft essentials",
    image: babyCareThumb,
    slug: "baby-care",
    group: "care",
    contain: true,
  },
];

const SLUG_MEDIA_MAP = DEFAULT_CATEGORIES.reduce((acc, cat) => {
  acc[cat.slug] = cat;
  return acc;
}, {});

/* ── Top promo highlights ── */
const PROMO_HIGHLIGHTS = [
  {
    title: "Pure Edible Oils & Ghee",
    subtitle: "Cold-pressed mustard, refined oils & rich desi ghee",
    offer: "Upto 20% Off",
    slug: "edible-oils-ghee",
    image: kitchenOilsImg,
    featured: true,
  },
  {
    title: "Daily Grains & Pulses",
    subtitle: "Aged basmati, wheat atta & protein-rich dals",
    offer: "Best Kirana Prices",
    slug: "staples-grains",
    image: kitchenGrainsImg,
  },
  {
    title: "Aromatic Spices & Masalas",
    subtitle: "Handpicked whole spices & vibrant everyday blends",
    offer: "Freshly Packed",
    slug: "spices-masalas",
    image: kitchenSpicesImg,
  },
];

/* ── Why Rajbhog pillars ── */
const WHY_PILLARS = [
  {
    Icon: ShieldCheck,
    title: "Pure & Authentic",
    desc: "Edible oils, ghee and grains sourced with strict purity checks before reaching your shelf.",
    tone: "amber",
  },
  {
    Icon: BadgeCheck,
    title: "Quality Assured",
    desc: "Fresh stock checked carefully so every pack you open meets family standards.",
    tone: "green",
  },
  {
    Icon: Store,
    title: "Neighbourhood Trust",
    desc: "The warmth and accountability of your local kirana with modern online ease.",
    tone: "blue",
  },
  {
    Icon: IndianRupee,
    title: "Fair Honest Pricing",
    desc: "Transparent everyday rates with seasonal coupons and zero hidden charges.",
    tone: "rose",
  },
];

/* ── How ordering works ── */
const ORDER_STEPS = [
  {
    step: "01",
    Icon: ShoppingBag,
    title: "Browse Essentials",
    desc: "Explore 16+ categories and add daily kitchen needs to your cart.",
  },
  {
    step: "02",
    Icon: CreditCard,
    title: "Simple Checkout",
    desc: "Apply coupons and pay securely via UPI, card, net banking or COD.",
  },
  {
    step: "03",
    Icon: Truck,
    title: "Doorstep Delivery",
    desc: "Track your order live from packing straight to your kitchen door.",
  },
];

/* ── FAQ data ── */
const FAQS = [
  {
    q: "What is RAJBHOG and what products do you offer?",
    a: "RAJBHOG is your trusted neighbourhood kirana store online. We offer a wide range of daily essentials including edible oils & ghee, staples & grains, spices & masalas, pulses, dairy, snacks, beverages, household essentials, and much more — all sourced with strict quality checks.",
  },
  {
    q: "Are RAJBHOG products quality verified?",
    a: "Absolutely. Every product on RAJBHOG is carefully selected and verified before it is made available. We prioritise purity and authenticity, especially for edible oils, grains and daily groceries that your family depends on.",
  },
  {
    q: "How do I place an order on RAJBHOG?",
    a: "Simply browse our categories, select the products you need, add them to your cart, set your default delivery address, choose your payment method and place the order. It takes less than two minutes!",
  },
  {
    q: "What payment methods are accepted?",
    a: "We accept Cash on Delivery (COD), UPI (Google Pay, PhonePe, Paytm), Credit/Debit Cards (Visa, MasterCard, RuPay), and Net Banking across all major banks.",
  },
  {
    q: "Can I cancel or modify my order after placing it?",
    a: "Yes, you can cancel an order as long as it is in the 'Placed' or 'Confirmed' status. Once the order is packed or out for delivery, cancellation is no longer possible. You can manage your orders from the My Orders section.",
  },
  {
    q: "Are there any coupons or discounts available?",
    a: "Yes! We regularly offer coupon codes and seasonal discounts. You can apply a coupon code during checkout in the Order Summary section. Keep an eye on our store for the latest offers.",
  },
  {
    q: "How do I track my order?",
    a: "After placing an order you can track its status in real-time from the My Orders page. We'll update your order status at every stage — from Placed to Delivered.",
  },
  {
    q: "How do I contact RAJBHOG support?",
    a: "You can reach us at rajbhogstore@gmail.com or use the Contact Us page anytime. Our team is happy to assist you with any questions or concerns.",
  },
];

export default function Home() {
  const [apiCategories, setApiCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [storeReviewSummary, setStoreReviewSummary] = useState({
    averageRating: 0,
    totalReviews: 0,
    fiveStarCount: 0,
    fourStarCount: 0,
    threeStarCount: 0,
    twoStarCount: 0,
    oneStarCount: 0,
    reviews: [],
  });
  const [activeGroup, setActiveGroup] = useState("all");
  const [showAllCats, setShowAllCats] = useState(false);
  const [addingProductId, setAddingProductId] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [leadForm, setLeadForm] = useState({ email: "", fullName: "", phoneNumber: "" });
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadSubscribed, setLeadSubscribed] = useState(() => {
    try {
      return Boolean(localStorage.getItem("rb_lead_subscribed"));
    } catch {
      return false;
    }
  });
  const navigate = useNavigate();

  /* Track anonymous website visit once per session for marketing analytics */
  useEffect(() => {
    trackVisitorVisitOnce();
  }, []);

  /* Fetch live categories and silently enhance metadata when available */
  useEffect(() => {
    let mounted = true;
    getCategories()
      .then((res) => {
        if (mounted && Array.isArray(res?.data)) {
          setApiCategories(res.data);
        }
      })
      .catch(() => {
        /* Gracefully fall back to curated default categories */
      });

    /* Pull a few real stocked products for the Featured strip */
    Promise.allSettled([
      getProductsByCategorySlug("edible-oils-ghee"),
      getProductsByCategorySlug("spices-masalas"),
      getProductsByCategorySlug("staples-grains"),
    ]).then((results) => {
      if (!mounted) return;
      const items = [];
      results.forEach((r) => {
        if (r.status === "fulfilled" && Array.isArray(r.value?.data)) {
          items.push(...r.value.data.slice(0, 2));
        }
      });
      const unique = [];
      const seen = new Set();
      for (const p of items) {
        const key = p.slug || p.id;
        if (key && !seen.has(key)) {
          seen.add(key);
          unique.push(p);
        }
      }
      const picked = unique.slice(0, 4);
      Promise.allSettled(picked.map((p) => getVariantsByProduct(p.id))).then(
        (varResults) => {
          if (!mounted) return;
          const enriched = picked.map((p, idx) => {
            const vr = varResults[idx];
            const variants =
              vr?.status === "fulfilled" && Array.isArray(vr.value?.data)
                ? vr.value.data.filter((v) => v.isActive !== false)
                : [];
            const defaultVariant =
              variants.find((v) => Number(v.stock || 0) > 0) ||
              variants[0] ||
              null;
            return { ...p, defaultVariant };
          });
          setFeaturedProducts(enriched);
        },
      );
    });

    const loadBrandReviews = () => {
      fetchPublicStoreReviews()
        .then((res) => {
          if (mounted && res?.data) {
            setStoreReviewSummary(res.data);
          }
        })
        .catch(() => {});
    };

    loadBrandReviews();
    const pollId = window.setInterval(loadBrandReviews, 25000);
    const onNewReview = () => loadBrandReviews();
    window.addEventListener("rb:store-review-submitted", onNewReview);

    return () => {
      mounted = false;
      window.clearInterval(pollId);
      window.removeEventListener("rb:store-review-submitted", onNewReview);
    };
  }, []);

  /* Show scroll-to-top button after scrolling down */
  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 520);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const mergedCategories = useMemo(() => {
    if (!apiCategories.length) return DEFAULT_CATEGORIES;

    const apiBySlug = new Map(
      apiCategories.map((item) => [item.slug, item])
    );

    const curated = DEFAULT_CATEGORIES.map((cat) => {
      const live = apiBySlug.get(cat.slug);
      return live
        ? {
            ...cat,
            title: live.name || cat.title,
          }
        : cat;
    });

    const extraFromApi = apiCategories
      .filter((item) => item?.slug && !SLUG_MEDIA_MAP[item.slug])
      .map((item) => ({
        title: item.name || item.slug.replace(/-/g, " "),
        subtitle: "Everyday essential",
        image: kitchenPantryImg,
        slug: item.slug,
        group: "staples",
      }));

    return [...curated, ...extraFromApi];
  }, [apiCategories]);

  const filteredCategories = useMemo(() => {
    if (activeGroup === "all") return mergedCategories;
    return mergedCategories.filter((cat) => cat.group === activeGroup);
  }, [mergedCategories, activeGroup]);

  const visibleCategories = useMemo(
    () => (showAllCats ? filteredCategories : filteredCategories.slice(0, 8)),
    [filteredCategories, showAllCats],
  );

  const handleAddFeaturedToCart = async (e, product) => {
    e.stopPropagation();
    const variant = product.defaultVariant;
    if (!variant || Number(variant.stock || 0) <= 0) return;

    const token = localStorage.getItem("token");
    const isLoggedIn = token && token !== "undefined" && token !== "null";

    if (!isLoggedIn) {
      localStorage.setItem(
        "pendingCart",
        JSON.stringify({ productVariantId: variant.id, quantity: 1 }),
      );
      toast.error("Please sign in to add items to your cart");
      navigate("/login", { state: { redirectTo: "/" } });
      return;
    }

    try {
      setAddingProductId(product.id);
      await addToCart({
        productId: product.id,
        variantId: variant.id,
        quantity: 1,
      });
      toast.success("Added to cart");
    } catch {
      toast.error("Failed to add item to cart");
    } finally {
      setAddingProductId(null);
    }
  };

  const scrollToCategories = () => {
    document
      .getElementById("categories")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleFaq = (idx) => {
    setOpenFaq((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="hm-page">
      <Navbar />

      <main className="hm-main">
        {/* ═══════════════ 1. COMPACT HERO ═══════════════ */}
        <section className="hm-hero hm-hero--compact">
          <div className="hm-hero-glow hm-hero-glow--1" aria-hidden="true" />
          <div className="hm-hero-glow hm-hero-glow--2" aria-hidden="true" />
          <div className="hm-hero-grain" aria-hidden="true" />
          <span className="hm-hero-watermark" aria-hidden="true">
            RAJBHOG
          </span>

          <div className="hm-container hm-hero-grid">
            {/* Left copy */}
            <div className="hm-hero-copy">
              <div className="hm-eyebrow hm-eyebrow--dark">
                <Sparkles size={13} />
                <span>Pure · Trusted · Honest</span>
              </div>

              <h1 className="hm-hero-title">
                Your trusted{" "}
                <em className="hm-hero-accent">Kirana Store</em> for daily
                essentials
              </h1>

              <p className="hm-hero-sub">
                Cold-pressed oils, aged grains, aromatic spices and everyday
                household essentials — delivered fresh from Nokha to your door.
              </p>

              <div className="hm-hero-actions">
                <button
                  type="button"
                  className="hm-btn hm-btn--gold"
                  onClick={scrollToCategories}
                >
                  <span>Shop Essentials</span>
                  <ArrowRight size={17} />
                </button>
              </div>

              <div className="hm-hero-metrics" aria-label="Store highlights">
                <div className="hm-metric">
                  <Store size={14} className="hm-metric-icon" />
                  <span>16+ Categories</span>
                </div>
                <span className="hm-metric-dot" aria-hidden="true" />
                <div className="hm-metric">
                  <Zap size={14} className="hm-metric-icon" />
                  <span>Same-day Delivery</span>
                </div>
                <span className="hm-metric-dot" aria-hidden="true" />
                <div className="hm-metric">
                  <ShieldCheck size={14} className="hm-metric-icon" />
                  <span>UPI &amp; COD</span>
                </div>
              </div>
            </div>

            {/* Right editorial visual */}
            <div className="hm-hero-visual">
              <div className="hm-hero-frame">
                <img
                  src={heroEssentialsImg}
                  alt="Pure mustard oil bottle, brass bowls of Indian spices, basmati rice and yellow lentils on dark walnut wood"
                  className="hm-hero-img"
                  loading="eager"
                />
                <div className="hm-hero-frame-scrim" aria-hidden="true" />
              </div>

              <div className="hm-float-card hm-float-card--top">
                <span className="hm-float-icon hm-float-icon--amber">
                  <Flame size={15} />
                </span>
                <div>
                  <strong>Upto 20% Off</strong>
                  <span>Edible Oils &amp; Ghee</span>
                </div>
              </div>

              <div className="hm-float-card hm-float-card--bottom">
                <span className="hm-float-icon hm-float-icon--green">
                  <BadgeCheck size={15} />
                </span>
                <div>
                  <strong>100% Pure Stock</strong>
                  <span>Verified before dispatch</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ 2. CATEGORIES (COMPACT) ═══════════════ */}
        <section id="categories" className="hm-categories">
          <span className="hm-bg-word hm-bg-word--categories" aria-hidden="true">
            ESSENTIALS
          </span>
          <div className="hm-container hm-layer-front">
            <div className="hm-section-head hm-section-head--split">
              <div>
                <div className="hm-eyebrow">
                  <Store size={12} />
                  <span>Our Categories</span>
                </div>
                <h2 className="hm-section-title">
                  Fresh from <em>RAJBHOG</em>
                </h2>
              </div>

              <div className="hm-cat-controls">
                <div
                  className="hm-filter-tabs"
                  role="tablist"
                  aria-label="Filter categories"
                >
                  {CATEGORY_GROUPS.map((group) => {
                    const count =
                      group.id === "all"
                        ? mergedCategories.length
                        : mergedCategories.filter((c) => c.group === group.id)
                            .length;
                    const active = activeGroup === group.id;
                    return (
                      <button
                        key={group.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={`hm-filter-tab ${
                          active ? "hm-filter-tab--active" : ""
                        }`}
                        onClick={() => {
                          setActiveGroup(group.id);
                          setShowAllCats(false);
                        }}
                      >
                        <span>{group.label}</span>
                        <span className="hm-filter-count">{count}</span>
                      </button>
                    );
                  })}
                </div>

                {filteredCategories.length > 8 && (
                  <button
                    type="button"
                    className="hm-btn hm-btn--outline-dark hm-btn--sm"
                    onClick={() => setShowAllCats((v) => !v)}
                  >
                    <span>
                      {showAllCats
                        ? "Show less"
                        : `View all (${filteredCategories.length})`}
                    </span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="hm-cat-grid hm-cat-grid--compact">
              {visibleCategories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  className="hm-cat-card hm-cat-card--compact"
                  onClick={() => navigate(`/products/${cat.slug}`)}
                >
                  <div
                    className={`hm-cat-media ${
                      cat.contain ? "hm-cat-media--contain" : ""
                    }`}
                  >
                    <img src={cat.image} alt={cat.title} loading="lazy" />
                  </div>
                  <div className="hm-cat-body">
                    <h3 className="hm-cat-title">{cat.title}</h3>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ 3. FEATURED PRODUCTS ═══════════════ */}
        {featuredProducts.length > 0 && (
          <section className="hm-featured">
            <div className="hm-container">
              <div className="hm-section-head hm-section-head--split">
                <div>
                  <div className="hm-eyebrow">
                    <ShoppingBag size={12} />
                    <span>In Stock Now</span>
                  </div>
                  <h2 className="hm-section-title">
                    Featured from <em>our shelves</em>
                  </h2>
                  <p className="hm-section-sub">
                    Real everyday essentials available to order right now.
                  </p>
                </div>
                <button
                  type="button"
                  className="hm-btn hm-btn--outline-dark hm-btn--sm"
                  onClick={() => navigate("/products/edible-oils-ghee")}
                >
                  <span>Explore Oils &amp; Ghee</span>
                  <ArrowRight size={14} />
                </button>
              </div>

              <div className="hm-prod-grid">
                {featuredProducts.map((product) => {
                  const v = product.defaultVariant;
                  const outOfStock = !v || Number(v.stock || 0) <= 0;
                  const busy = addingProductId === product.id;
                  return (
                    <article
                      key={product.id ?? product.slug}
                      className="hm-prod-card"
                      onClick={() => navigate(`/product/${product.slug}`)}
                    >
                      <div className="hm-prod-media">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            loading="lazy"
                          />
                        ) : (
                          <div className="hm-prod-empty">
                            <Package size={32} />
                          </div>
                        )}
                        <span className="hm-prod-pill">
                          {outOfStock ? "Out of stock" : "Available"}
                        </span>
                      </div>
                      <div className="hm-prod-body">
                        <h3>{product.name}</h3>
                        {v ? (
                          <div className="hm-prod-meta">
                            <span className="hm-prod-size">{v.unit}</span>
                            <strong className="hm-prod-price">
                              ₹{Number(v.price).toLocaleString("en-IN")}
                            </strong>
                          </div>
                        ) : (
                          product.description && <p>{product.description}</p>
                        )}
                        <div className="hm-prod-actions">
                          {v ? (
                            <button
                              type="button"
                              className="hm-prod-add-btn"
                              disabled={outOfStock || busy}
                              onClick={(e) => handleAddFeaturedToCart(e, product)}
                            >
                              <ShoppingBag size={14} />
                              <span>
                                {busy
                                  ? "Adding…"
                                  : outOfStock
                                    ? "Out of stock"
                                    : "Add"}
                              </span>
                            </button>
                          ) : (
                            <span className="hm-prod-cta">
                              View options <ArrowRight size={13} />
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ═══════════════ 4. ONE OFFERS ROW ═══════════════ */}
        <section className="hm-highlights">
          <div className="hm-container">
            <div className="hm-promo-grid">
              {PROMO_HIGHLIGHTS.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  className={`hm-promo-card ${
                    item.featured ? "hm-promo-card--featured" : ""
                  }`}
                  onClick={() => navigate(`/products/${item.slug}`)}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="hm-promo-img"
                    loading="lazy"
                  />
                  <div className="hm-promo-scrim" aria-hidden="true" />
                  <div className="hm-promo-body">
                    <span className="hm-promo-pill">{item.offer}</span>
                    <h3>{item.title}</h3>
                    <p>{item.subtitle}</p>
                    <span className="hm-promo-link">
                      Shop now <ArrowRight size={14} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ 5. WHY RAJBHOG + HOW ORDERING WORKS ═══════════════ */}
        <section className="hm-why">
          <span className="hm-bg-word hm-bg-word--why" aria-hidden="true">
            PURITY &amp; TRUST
          </span>
          <div className="hm-container hm-layer-front">
            <div className="hm-section-head">
              <div className="hm-eyebrow">
                <Award size={12} />
                <span>Our Promise</span>
              </div>
              <h2 className="hm-section-title">
                Why families choose <em>RAJBHOG</em>
              </h2>
              <p className="hm-section-sub">
                Traditional kirana warmth paired with quick 3-step ordering.
              </p>
            </div>

            <div className="hm-why-grid">
              {WHY_PILLARS.map((item) => {
                const Icon = item.Icon;
                return (
                  <div key={item.title} className={`hm-why-card hm-why-card--${item.tone}`}>
                    <div className="hm-why-icon">
                      <Icon size={20} />
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="hm-steps-wrap">
              <div className="hm-steps-grid">
                {ORDER_STEPS.map((item) => {
                  const Icon = item.Icon;
                  return (
                    <div key={item.step} className="hm-step-card">
                      <div className="hm-step-top">
                        <span className="hm-step-num">{item.step}</span>
                        <span className="hm-step-icon">
                          <Icon size={16} />
                        </span>
                      </div>
                      <h4>{item.title}</h4>
                      <p>{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ 6. REVIEWS ═══════════════ */}
        <section
          className="hm-reviews"
          aria-label="RAJBHOG verified customer ratings and reviews"
        >
          <div className="hm-container">
            <div className="hm-section-head">
              <div className="hm-eyebrow">
                <Star size={12} />
                <span>Live Community Trust</span>
              </div>
              <h2 className="hm-section-title">
                Loved by <em>RAJBHOG</em> Families
              </h2>
              <p className="hm-section-sub">
                Verified ratings and reviews shared by real customers after
                their doorstep delivery.
              </p>
            </div>

            <div className="hm-reviews-layout">
              <div className="hm-reviews-summary">
                <div className="hm-reviews-head">
                  <div>
                    <div className="hm-reviews-kicker">
                      Overall Brand Rating
                    </div>
                    <div className="hm-reviews-score">
                      <strong>
                        {storeReviewSummary.totalReviews > 0
                          ? Number(storeReviewSummary.averageRating || 0).toFixed(1)
                          : "New"}
                      </strong>
                      {storeReviewSummary.totalReviews > 0 && <span>/ 5</span>}
                    </div>
                  </div>
                  <div className="hm-reviews-stars-wrap">
                    <div className="hm-reviews-stars">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={16}
                          fill={
                            s <= Math.round(Number(storeReviewSummary.averageRating || 0))
                              ? "#f4c430"
                              : "none"
                          }
                          stroke="#f4c430"
                        />
                      ))}
                    </div>
                    <div className="hm-reviews-count">
                      {storeReviewSummary.totalReviews}{" "}
                      {storeReviewSummary.totalReviews === 1 ? "verified review" : "verified reviews"}
                    </div>
                  </div>
                </div>

                <div className="hm-reviews-bars">
                  {[
                    { star: 5, count: storeReviewSummary.fiveStarCount || 0 },
                    { star: 4, count: storeReviewSummary.fourStarCount || 0 },
                    { star: 3, count: storeReviewSummary.threeStarCount || 0 },
                    { star: 2, count: storeReviewSummary.twoStarCount || 0 },
                    { star: 1, count: storeReviewSummary.oneStarCount || 0 },
                  ].map((row) => {
                    const total = storeReviewSummary.totalReviews || 0;
                    const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
                    return (
                      <div key={row.star} className="hm-reviews-bar-row">
                        <span className="hm-reviews-bar-label">{row.star}★</span>
                        <div className="hm-reviews-bar-track">
                          <div
                            className="hm-reviews-bar-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="hm-reviews-bar-num">{row.count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="hm-reviews-grid">
                {Array.isArray(storeReviewSummary.reviews) && storeReviewSummary.reviews.length > 0 ? (
                  storeReviewSummary.reviews.slice(0, 4).map((rev) => (
                    <article key={rev.id} className="hm-review-card">
                      <div>
                        <div className="hm-review-card-top">
                          <div className="hm-reviews-stars">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                size={14}
                                fill={s <= rev.rating ? "#f4c430" : "none"}
                                stroke={s <= rev.rating ? "#d4961a" : "#d6c8b8"}
                              />
                            ))}
                          </div>
                          <span className="hm-review-verified">
                            Verified Buyer
                          </span>
                        </div>
                        <p className="hm-review-comment">
                          {rev.comment ? `“${rev.comment}”` : "Rated RAJBHOG experience."}
                        </p>
                      </div>

                      <div className="hm-review-author">
                        <div className="hm-review-author-left">
                          <span className="hm-review-avatar">
                            {(rev.userName || "R").charAt(0).toUpperCase()}
                          </span>
                          <strong>{rev.userName || "RAJBHOG Customer"}</strong>
                        </div>
                        {rev.createdAt && (
                          <span className="hm-review-date">
                            {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        )}
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="hm-reviews-empty">
                    <Star size={26} color="#d4961a" />
                    <strong>Real Customer Reviews Appear Here</strong>
                    <p>
                      After their first delivered order, customers are invited
                      to rate RAJBHOG once — every verified review shows up here
                      live!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ 7. STORE LOCATION & CONTACT ═══════════════ */}
        <section className="hm-local">
          <div className="hm-container">
            <div className="hm-local-card">
              <div className="hm-local-story">
                <div className="hm-eyebrow">
                  <MapPin size={12} />
                  <span>From Nokha, with Purity</span>
                </div>
                <h2 className="hm-section-title">
                  Your real neighbourhood <em>kirana</em>, now online
                </h2>
                <p className="hm-local-text">
                  RAJBHOG began with a simple promise to local families — bring
                  the honesty, warmth, and careful quality checks of your corner
                  kirana store to the convenience of your phone. Every order is
                  packed locally with care and delivered straight from our
                  shelves to your kitchen.
                </p>
                <div className="hm-local-actions">
                  <Link to="/contact" className="hm-btn hm-btn--primary hm-btn--sm">
                    <span>Contact Store</span>
                    <ArrowRight size={14} />
                  </Link>
                  <a
                    href="tel:+919876543210"
                    className="hm-btn hm-btn--outline-dark hm-btn--sm"
                  >
                    <Phone size={14} />
                    <span>+91 98765 43210</span>
                  </a>
                </div>
              </div>

              <div className="hm-local-details">
                <div className="hm-local-detail">
                  <span className="hm-local-icon" aria-hidden="true">
                    <Truck size={18} />
                  </span>
                  <div>
                    <strong>Local Delivery Area</strong>
                    <span>Nokha, Sasaram &amp; nearby Rohtas areas</span>
                  </div>
                </div>
                <div className="hm-local-detail">
                  <span className="hm-local-icon" aria-hidden="true">
                    <MapPin size={18} />
                  </span>
                  <div>
                    <strong>Store Address</strong>
                    <span>Nokha, Sasaram, Rohtas, Bihar — 802215</span>
                  </div>
                </div>
                <div className="hm-local-detail">
                  <span className="hm-local-icon" aria-hidden="true">
                    <Clock size={18} />
                  </span>
                  <div>
                    <strong>Support Hours</strong>
                    <span>Open daily · Replies within 24 hours</span>
                  </div>
                </div>
                <div className="hm-local-detail">
                  <span className="hm-local-icon" aria-hidden="true">
                    <Mail size={18} />
                  </span>
                  <div>
                    <strong>Email Us</strong>
                    <a href="mailto:rajbhogstore@gmail.com">
                      rajbhogstore@gmail.com
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ 8. FAQ ═══════════════ */}
        <section id="faq" className="hm-faq">
          <span className="hm-bg-word hm-bg-word--faq" aria-hidden="true">
            Ask Us
          </span>
          <div className="hm-container hm-layer-front">
            <div className="hm-section-head">
              <div className="hm-eyebrow">
                <MessageCircle size={12} />
                <span>Have Questions?</span>
              </div>
              <h2 className="hm-section-title">
                Frequently Asked <em>Questions</em>
              </h2>
              <p className="hm-section-sub">
                Everything you need to know about shopping with RAJBHOG —
                answered honestly.
              </p>
            </div>

            <div className="hm-faq-grid">
              <div className="hm-faq-col">
                {FAQS.filter((_, i) => i % 2 === 0).map((item) => {
                  const idx = FAQS.indexOf(item);
                  return (
                    <FaqItem
                      key={idx}
                      item={item}
                      idx={idx}
                      isOpen={openFaq === idx}
                      onToggle={toggleFaq}
                    />
                  );
                })}
              </div>
              <div className="hm-faq-col">
                {FAQS.filter((_, i) => i % 2 !== 0).map((item) => {
                  const idx = FAQS.indexOf(item);
                  return (
                    <FaqItem
                      key={idx}
                      item={item}
                      idx={idx}
                      isOpen={openFaq === idx}
                      onToggle={toggleFaq}
                    />
                  );
                })}
              </div>
            </div>

            <div className="hm-faq-support">
              <div className="hm-faq-support-icon">
                <HelpCircle size={22} />
              </div>
              <div className="hm-faq-support-text">
                <p className="hm-faq-support-title">Still have questions?</p>
                <p className="hm-faq-support-sub">
                  Our local team is happy to help with orders, products or
                  delivery details.
                </p>
              </div>
              <div className="hm-faq-support-actions">
                <Link to="/contact" className="hm-btn hm-btn--gold hm-btn--sm">
                  <span>Contact Us</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ VISITOR MARKETING OPT-IN ═══════════════ */}
        <section className="hm-section hm-section--tight" aria-label="Exclusive Offers Signup">
          <div className="hm-container">
            <div className="hm-newsletter">
              <div className="hm-newsletter-copy">
                <span className="hm-eyebrow hm-eyebrow--gold">
                  <Sparkles size={13} />
                  <span>Exclusive Deals &amp; Festive Offers</span>
                </span>
                <h2>Get RAJBHOG sale alerts &amp; coupon codes in your inbox</h2>
                <p>
                  Subscribe for New Year sales, festival discounts, and early-bird
                  pantry deals delivered directly to your email.
                </p>
              </div>

              {leadSubscribed ? (
                <div className="hm-newsletter-done" role="status">
                  <BadgeCheck size={20} />
                  <span>
                    You&apos;re on the VIP list! Watch your inbox for upcoming RAJBHOG offers.
                  </span>
                </div>
              ) : (
                <form
                  className="hm-newsletter-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const email = leadForm.email.trim();
                    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                      toast.error("Please enter a valid email address");
                      return;
                    }
                    try {
                      setLeadSubmitting(true);
                      const res = await subscribeVisitorLead({
                        email,
                        fullName: leadForm.fullName.trim(),
                        phoneNumber: leadForm.phoneNumber.trim(),
                      });
                      try {
                        localStorage.setItem("rb_lead_subscribed", "1");
                      } catch {
                        // ignore
                      }
                      setLeadSubscribed(true);
                      toast.success(
                        res?.message || "Subscribed! Watch your inbox for RAJBHOG offers."
                      );
                    } catch (err) {
                      toast.error(
                        err?.response?.data?.message ||
                          "Could not subscribe right now. Please try again."
                      );
                    } finally {
                      setLeadSubmitting(false);
                    }
                  }}
                >
                  <div className="hm-newsletter-inputs">
                    <input
                      type="text"
                      placeholder="Your name (optional)"
                      maxLength={80}
                      value={leadForm.fullName}
                      onChange={(e) =>
                        setLeadForm((p) => ({ ...p, fullName: e.target.value }))
                      }
                      className="hm-newsletter-input"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Enter your email address *"
                      value={leadForm.email}
                      onChange={(e) =>
                        setLeadForm((p) => ({ ...p, email: e.target.value }))
                      }
                      className="hm-newsletter-input"
                    />
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="WhatsApp / Mobile (optional)"
                      value={leadForm.phoneNumber}
                      onChange={(e) =>
                        setLeadForm((p) => ({
                          ...p,
                          phoneNumber: e.target.value.replace(/\D/g, ""),
                        }))
                      }
                      className="hm-newsletter-input"
                    />
                  </div>
                  <button
                    type="submit"
                    className="hm-btn hm-btn--gold"
                    disabled={leadSubmitting}
                  >
                    <span>{leadSubmitting ? "Joining…" : "Get Offers"}</span>
                    <ArrowRight size={15} />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* ═══════════════ FOOTER ═══════════════ */}
      <footer className="hm-footer">
        <div className="hm-footer-top-bar" aria-hidden="true" />
        <span className="hm-footer-watermark" aria-hidden="true">
          RAJBHOG
        </span>

        <div className="hm-container hm-layer-front">
          <div className="hm-footer-grid">
            {/* Brand column */}
            <div className="hm-footer-brand">
              <div className="hm-footer-logo">
                <span className="hm-footer-emblem" aria-hidden="true">
                  <svg viewBox="0 0 44 44" fill="none">
                    <defs>
                      <linearGradient
                        id="rbFooterGold"
                        x1="2"
                        y1="2"
                        x2="42"
                        y2="42"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor="#FDE593" />
                        <stop offset="55%" stopColor="#E6B330" />
                        <stop offset="100%" stopColor="#B87E10" />
                      </linearGradient>
                    </defs>
                    <rect
                      width="44"
                      height="44"
                      rx="12"
                      fill="url(#rbFooterGold)"
                    />
                    <rect
                      x="2.4"
                      y="2.4"
                      width="39.2"
                      height="39.2"
                      rx="9.8"
                      stroke="#3B0919"
                      strokeOpacity="0.28"
                      strokeWidth="1.15"
                    />
                    <path
                      d="M16.2 12.6L18.9 10.1L22 12.4L25.1 10.1L27.8 12.6"
                      stroke="#3B0919"
                      strokeOpacity="0.72"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="22" cy="8.3" r="1.1" fill="#3B0919" fillOpacity="0.72" />
                    <text
                      x="22"
                      y="29"
                      textAnchor="middle"
                      fontFamily="'Cormorant Garamond', Georgia, serif"
                      fontSize="19.5"
                      fontWeight="700"
                      fill="#2B0511"
                      letterSpacing="-0.5"
                    >
                      RB
                    </text>
                    <path
                      d="M11.5 34H19M25 34H32.5"
                      stroke="#3B0919"
                      strokeOpacity="0.48"
                      strokeWidth="0.9"
                      strokeLinecap="round"
                    />
                    <path
                      d="M22 32.5L23.5 34L22 35.5L20.5 34L22 32.5Z"
                      fill="#3B0919"
                      fillOpacity="0.7"
                    />
                  </svg>
                </span>
                <div className="hm-footer-wordwrap">
                  <div className="hm-footer-wordmark">
                    <span className="hm-footer-logo-raj">RAJ</span>
                    <span className="hm-footer-logo-bhog">BHOG</span>
                  </div>
                  <p className="hm-footer-tagline">जो भी खाए, दोस्त बन जाए</p>
                </div>
              </div>
              <p className="hm-footer-desc">
                Your neighbourhood <em>kirana store</em> built on{" "}
                <em>purity</em>, <em>quality</em> and <em>honest pricing</em>.
                Thoughtfully curated essentials for every Indian kitchen.
              </p>
              <div className="hm-footer-badges">
                <span className="hm-footer-badge">
                  <ShieldCheck size={12} /> 100% Pure
                </span>
                <span className="hm-footer-badge">
                  <Store size={12} /> Local Kirana
                </span>
                <span className="hm-footer-badge">
                  <Heart size={12} /> Family Trusted
                </span>
              </div>
            </div>

            {/* Categories + Explore grouped cleanly for mobile 2-col */}
            <div className="hm-footer-nav-pair">
              <div className="hm-footer-col">
                <h4 className="hm-footer-col-title">Shop Aisles</h4>
                <ul className="hm-footer-links">
                  {[
                    { label: "Edible Oils & Ghee", slug: "edible-oils-ghee" },
                    { label: "Staples & Grains", slug: "staples-grains" },
                    { label: "Spices & Masalas", slug: "spices-masalas" },
                    { label: "Pulses & Dals", slug: "pulses-dals" },
                    { label: "Dairy & Bakery", slug: "dairy-bakery" },
                    { label: "Snacks & Namkeen", slug: "snacks-biscuits" },
                  ].map((link) => (
                    <li key={link.slug}>
                      <Link to={`/products/${link.slug}`}>{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="hm-footer-col">
                <h4 className="hm-footer-col-title">Explore</h4>
                <ul className="hm-footer-links">
                  <li>
                    <Link to="/">Home</Link>
                  </li>
                  <li>
                    <Link to="/contact">Contact Us</Link>
                  </li>
                  <li>
                    <Link to="/login">Sign In with OTP</Link>
                  </li>
                  <li>
                    <a href="#faq">Delivery &amp; FAQs</a>
                  </li>
                  <li>
                    <Link to="/products/dry-fruits-nuts">Dry Fruits &amp; Nuts</Link>
                  </li>
                  <li>
                    <Link to="/products/puja-essentials">Puja Essentials</Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Contact column */}
            <div className="hm-footer-col hm-footer-contact-col">
              <h4 className="hm-footer-col-title">Visit &amp; Contact</h4>
              <div className="hm-footer-contacts">
                <div className="hm-footer-contact">
                  <span className="hm-footer-contact-icon">
                    <MapPin size={15} />
                  </span>
                  <p>
                    Nokha, Sasaram, Rohtas
                    <br />
                    Bihar — 802215
                  </p>
                </div>
                <div className="hm-footer-contact">
                  <span className="hm-footer-contact-icon">
                    <Mail size={15} />
                  </span>
                  <a href="mailto:rajbhogstore@gmail.com">
                    rajbhogstore@gmail.com
                  </a>
                </div>
              </div>

              <p className="hm-footer-social-label">Follow Us</p>
              <div className="hm-footer-socials">
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hm-social"
                  aria-label="Facebook"
                >
                  <Facebook size={15} />
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hm-social"
                  aria-label="Instagram"
                >
                  <Instagram size={15} />
                </a>
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hm-social"
                  aria-label="Twitter"
                >
                  <Twitter size={15} />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="hm-footer-bottom">
          <div className="hm-container hm-footer-bottom-inner">
            <span className="hm-footer-copy">
              © {new Date().getFullYear()} RAJBHOG Stores. All rights reserved.
            </span>
            <span className="hm-footer-strip">
              Pure <span className="hm-diamond">◆</span> Trusted{" "}
              <span className="hm-diamond">◆</span> Honest
            </span>
            <span className="hm-footer-origin">Made with care in Bihar</span>
          </div>
        </div>
      </footer>

      {/* Subtle Scroll-to-Top button */}
      {showTopBtn && (
        <button
          type="button"
          className="hm-scroll-top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
        >
          <ArrowUp size={18} />
        </button>
      )}
      {!localStorage.getItem("role") && <PromoDiscountPopup mode="guest" />}
    </div>
  );
}

/* ── FAQ Accordion Item ── */
function FaqItem({ item, idx, isOpen, onToggle }) {
  return (
    <div className={`hm-faq-item ${isOpen ? "hm-faq-item--open" : ""}`}>
      <button
        type="button"
        className="hm-faq-q"
        onClick={() => onToggle(idx)}
        aria-expanded={isOpen}
      >
        <span className="hm-faq-num">{String(idx + 1).padStart(2, "0")}</span>
        <span className="hm-faq-q-text">{item.q}</span>
        <span className="hm-faq-chevron" aria-hidden="true">
          {isOpen ? <Minus size={14} /> : <Plus size={14} />}
        </span>
      </button>
      <div className="hm-faq-panel" aria-hidden={!isOpen}>
        <div className="hm-faq-panel-inner">
          <p>{item.a}</p>
        </div>
      </div>
    </div>
  );
}
