// src/pages/Home.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUp,
  Award,
  BadgeCheck,
  Clock,
  CreditCard,
  FileText,
  Flame,
  Heart,
  HelpCircle,
  IndianRupee,
  Instagram,
  Facebook,
  Twitter,
  KeyRound,
  Leaf,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  PackageCheck,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  Wallet,
  Zap,
} from "lucide-react";
import { getCategories } from "../api/public/categoryApi";
import { getProductsByCategorySlug } from "../api/public/productApi";
import { fetchPublicStoreReviews } from "../api/storeReviewApi";
import Navbar from "../components/Navbar";
import PromoDiscountPopup from "../components/PromoDiscountPopup";
import "../styles/Home.css";

/* ── Editorial feature images ── */
import heroEssentialsImg from "../assets/home/hero-essentials.jpg";
import kitchenOilsImg from "../assets/home/kitchen-oils.jpg";
import kitchenGrainsImg from "../assets/home/kitchen-grains.jpg";
import kitchenSpicesImg from "../assets/home/kitchen-spices.jpg";
import kitchenPantryImg from "../assets/home/kitchen-pantry.jpg";
import ctaKitchenBannerImg from "../assets/home/cta-kitchen-banner.jpg";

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

/* ── Editorial kitchen bento showcase ── */
const KITCHEN_STORIES = [
  {
    tag: "Cold-Pressed & Pure",
    title: "Cooking Oils & Desi Ghee",
    desc: "Unadulterated mustard oil, refined oils and granular ghee trusted by local kitchens.",
    image: kitchenOilsImg,
    slug: "edible-oils-ghee",
    large: true,
  },
  {
    tag: "Daily Harvest",
    title: "Rice, Atta & Whole Grains",
    desc: "Clean, long-grain basmati, chakki atta and everyday staples for every meal.",
    image: kitchenGrainsImg,
    slug: "staples-grains",
  },
  {
    tag: "Bold Aroma",
    title: "Whole Spices & Masalas",
    desc: "Turmeric, Kashmiri chili, cardamom and cumin packed to lock in aroma.",
    image: kitchenSpicesImg,
    slug: "spices-masalas",
  },
  {
    tag: "Family Pantry",
    title: "Dry Fruits, Honey & Tea",
    desc: "Crunchy almonds, cashews, jaggery and Assam tea for wholesome mornings.",
    image: kitchenPantryImg,
    slug: "dry-fruits-nuts",
  },
];

/* ── Value marquee strip ── */
const SERVICE_HIGHLIGHTS = [
  { Icon: Leaf, label: "100% Pure & Authentic" },
  { Icon: IndianRupee, label: "Honest Kirana Pricing" },
  { Icon: Truck, label: "Same-Day Local Delivery" },
  { Icon: CreditCard, label: "UPI, Cards & COD" },
  { Icon: PackageCheck, label: "Live Order Tracking" },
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

/* ── Genuine payment & order assurance features ── */
const ORDER_ASSURANCES = [
  {
    Icon: CreditCard,
    title: "Razorpay Secure Pay",
    desc: "UPI, Google Pay, PhonePe, Cards & Net Banking.",
  },
  {
    Icon: Wallet,
    title: "Cash on Delivery",
    desc: "Pay comfortably at your doorstep when it arrives.",
  },
  {
    Icon: FileText,
    title: "Instant PDF Invoice",
    desc: "Detailed GST-ready invoice emailed on every order.",
  },
  {
    Icon: KeyRound,
    title: "Passwordless OTP",
    desc: "Quick, safe sign-in with your email — no passwords.",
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
  const [openFaq, setOpenFaq] = useState(0);
  const [showTopBtn, setShowTopBtn] = useState(false);
  const navigate = useNavigate();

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
      setFeaturedProducts(unique.slice(0, 4));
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
        {/* ═══════════════ HERO ═══════════════ */}
        <section className="hm-hero">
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
                Shop cold-pressed edible oils, aged grains, aromatic spices and
                everyday household essentials — honest quality at fair local
                prices, delivered to your doorstep.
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
                <button
                  type="button"
                  className="hm-btn hm-btn--ghost"
                  onClick={() => navigate("/products/edible-oils-ghee")}
                >
                  <span>Explore Oils &amp; Ghee</span>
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

        {/* ═══════════════ EDITORIAL MARQUEE TICKER ═══════════════ */}
        <div className="hm-marquee" aria-hidden="true">
          <div className="hm-marquee-track">
            {[0, 1].map((dup) => (
              <div className="hm-marquee-group" key={dup}>
                <span>Pure Cold-Pressed Oils</span>
                <span className="hm-marquee-gem">◆</span>
                <span>Aged Basmati &amp; Grains</span>
                <span className="hm-marquee-gem">◆</span>
                <span>Handpicked Whole Spices</span>
                <span className="hm-marquee-gem">◆</span>
                <span>Honest Kirana Pricing</span>
                <span className="hm-marquee-gem">◆</span>
                <span>Doorstep Local Delivery</span>
                <span className="hm-marquee-gem">◆</span>
              </div>
            ))}
          </div>
        </div>

        {/* ═══════════════ SERVICE STRIP ═══════════════ */}
        <section className="hm-service-bar" aria-label="Service benefits">
          <div className="hm-container hm-service-list">
            {SERVICE_HIGHLIGHTS.map((item) => {
              const Icon = item.Icon;
              return (
                <div key={item.label} className="hm-service-item">
                  <span className="hm-service-icon">
                    <Icon size={16} />
                  </span>
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* ═══════════════ FEATURED PROMO CARDS ═══════════════ */}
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

        {/* ═══════════════ SHOP BY CATEGORY ═══════════════ */}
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
                <p className="hm-section-sub">
                  Everyday kitchen staples, snacks, and home care sourced with
                  purity.
                </p>
              </div>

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
                      onClick={() => setActiveGroup(group.id)}
                    >
                      <span>{group.label}</span>
                      <span className="hm-filter-count">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hm-cat-grid">
              {filteredCategories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  className="hm-cat-card"
                  onClick={() => navigate(`/products/${cat.slug}`)}
                >
                  <div
                    className={`hm-cat-media ${
                      cat.contain ? "hm-cat-media--contain" : ""
                    }`}
                  >
                    <img src={cat.image} alt={cat.title} loading="lazy" />
                    {cat.badge && (
                      <span className="hm-cat-badge">{cat.badge}</span>
                    )}
                  </div>
                  <div className="hm-cat-body">
                    <h3 className="hm-cat-title">{cat.title}</h3>
                    <p className="hm-cat-sub">{cat.subtitle}</p>
                    <span className="hm-cat-cta">
                      Explore <ArrowRight size={13} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ LIVE FEATURED PRODUCTS (when API returns items) ═══════════════ */}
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
                {featuredProducts.map((product) => (
                  <button
                    key={product.id ?? product.slug}
                    type="button"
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
                      <span className="hm-prod-pill">Available</span>
                    </div>
                    <div className="hm-prod-body">
                      <h3>{product.name}</h3>
                      {product.description && <p>{product.description}</p>}
                      <span className="hm-prod-cta">
                        View product <ArrowRight size={13} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ═══════════════ KITCHEN ESSENTIALS BENTO ═══════════════ */}
        <section className="hm-kitchen">
          <span className="hm-bg-word hm-bg-word--kitchen" aria-hidden="true">
            Heritage
          </span>
          <div className="hm-container hm-layer-front">
            <div className="hm-section-head">
              <div className="hm-eyebrow">
                <Flame size={12} />
                <span>Curated Picks</span>
              </div>
              <h2 className="hm-section-title">
                What&apos;s in your <em>kitchen</em> today?
              </h2>
              <p className="hm-section-sub">
                Handpicked pantry foundations crafted for everyday Indian meals.
              </p>
            </div>

            <div className="hm-bento">
              {KITCHEN_STORIES.map((story) => (
                <button
                  key={story.slug}
                  type="button"
                  className={`hm-bento-card ${
                    story.large ? "hm-bento-card--large" : ""
                  }`}
                  onClick={() => navigate(`/products/${story.slug}`)}
                >
                  <img src={story.image} alt={story.title} loading="lazy" />
                  <div className="hm-bento-scrim" aria-hidden="true" />
                  <div className="hm-bento-content">
                    <span className="hm-bento-tag">{story.tag}</span>
                    <h3>{story.title}</h3>
                    <p>{story.desc}</p>
                    <span className="hm-bento-cta">
                      Shop collection <ArrowRight size={14} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ WHY RAJBHOG + HOW IT WORKS ═══════════════ */}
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
                Traditional kirana warmth paired with dependable modern service.
              </p>
            </div>

            <div className="hm-why-grid">
              {WHY_PILLARS.map((item) => {
                const Icon = item.Icon;
                return (
                  <div key={item.title} className={`hm-why-card hm-why-card--${item.tone}`}>
                    <div className="hm-why-icon">
                      <Icon size={22} />
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* 3-step ordering flow */}
            <div className="hm-steps-wrap">
              <div className="hm-steps-head">
                <span className="hm-steps-eyebrow">
                  <Clock size={13} /> Order in under 2 minutes
                </span>
                <h3>How shopping works</h3>
              </div>
              <div className="hm-steps-grid">
                {ORDER_STEPS.map((item) => {
                  const Icon = item.Icon;
                  return (
                    <div key={item.step} className="hm-step-card">
                      <div className="hm-step-top">
                        <span className="hm-step-num">{item.step}</span>
                        <span className="hm-step-icon">
                          <Icon size={17} />
                        </span>
                      </div>
                      <h4>{item.title}</h4>
                      <p>{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Real payments & order assurances */}
            <div className="hm-assurance-grid">
              {ORDER_ASSURANCES.map((item) => {
                const Icon = item.Icon;
                return (
                  <div key={item.title} className="hm-assurance-item">
                    <span className="hm-assurance-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <div>
                      <h4>{item.title}</h4>
                      <p>{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════ LOCAL STORY & DELIVERY INFO ═══════════════ */}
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

        {/* ═══════════════ LIVE RAJBHOG BRAND RATING & REVIEWS ═══════════════ */}
        <section
          aria-label="RAJBHOG verified customer ratings and reviews"
          style={{
            padding: "58px 0",
            background: "linear-gradient(180deg, #fcf8f2 0%, #f7efe4 100%)",
            borderTop: "1px solid #eadfce",
            borderBottom: "1px solid #eadfce",
          }}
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

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: 20,
                alignItems: "stretch",
              }}
            >
              {/* Overall Rating Summary Card */}
              <div
                style={{
                  background: "linear-gradient(145deg, #4c0d21 0%, #6d1431 100%)",
                  borderRadius: 22,
                  padding: "24px 22px",
                  color: "#ffffff",
                  border: "1px solid rgba(212, 150, 26, 0.38)",
                  boxShadow: "0 20px 44px -20px rgba(76, 13, 33, 0.55)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 16,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#fde68a" }}>
                      Overall Brand Rating
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 4 }}>
                      <strong style={{ fontSize: "2.8rem", fontWeight: 800, lineHeight: 1, color: "#ffffff" }}>
                        {storeReviewSummary.totalReviews > 0
                          ? Number(storeReviewSummary.averageRating || 0).toFixed(1)
                          : "New"}
                      </strong>
                      {storeReviewSummary.totalReviews > 0 && (
                        <span style={{ fontSize: "1rem", color: "#fde68a", fontWeight: 700 }}>/ 5</span>
                      )}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 3 }}>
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
                    <div style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.8)", marginTop: 4, fontWeight: 600 }}>
                      {storeReviewSummary.totalReviews}{" "}
                      {storeReviewSummary.totalReviews === 1 ? "verified review" : "verified reviews"}
                    </div>
                  </div>
                </div>

                {/* Star Distribution */}
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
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
                      <div key={row.star} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.74rem" }}>
                        <span style={{ width: 26, fontWeight: 700, color: "#fde68a" }}>{row.star}★</span>
                        <div style={{ flex: 1, height: 7, borderRadius: 999, background: "rgba(255,255,255,0.16)", overflow: "hidden" }}>
                          <div style={{ width: `${pct}%`, height: "100%", borderRadius: 999, background: "#f4c430" }} />
                        </div>
                        <span style={{ width: 28, textAlign: "right", color: "rgba(255,255,255,0.82)", fontWeight: 700 }}>
                          {row.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Verified Customer Review Cards */}
              <div
                style={{
                  gridColumn: "span 2",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                  gap: 14,
                }}
              >
                {Array.isArray(storeReviewSummary.reviews) && storeReviewSummary.reviews.length > 0 ? (
                  storeReviewSummary.reviews.slice(0, 4).map((rev) => (
                    <article
                      key={rev.id}
                      style={{
                        background: "#ffffff",
                        border: "1px solid #eadfce",
                        borderRadius: 18,
                        padding: "18px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        gap: 12,
                        boxShadow: "0 8px 22px -16px rgba(49, 8, 21, 0.2)",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                          <div style={{ display: "inline-flex", gap: 2 }}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                size={14}
                                fill={s <= rev.rating ? "#f4c430" : "none"}
                                stroke={s <= rev.rating ? "#d4961a" : "#d6c8b8"}
                              />
                            ))}
                          </div>
                          <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#15803d", background: "#ecfdf3", padding: "2px 8px", borderRadius: 999 }}>
                            Verified Buyer
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: "0.86rem", color: "#3d2c31", lineHeight: 1.55 }}>
                          {rev.comment ? `“${rev.comment}”` : "Rated RAJBHOG experience."}
                        </p>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #f2e8da", paddingTop: 10 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 999,
                              background: "#faedf1",
                              color: "#6d1431",
                              fontSize: "0.74rem",
                              fontWeight: 800,
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            {(rev.userName || "R").charAt(0).toUpperCase()}
                          </span>
                          <strong style={{ fontSize: "0.82rem", color: "#1e0d12" }}>
                            {rev.userName || "RAJBHOG Customer"}
                          </strong>
                        </div>
                        {rev.createdAt && (
                          <span style={{ fontSize: "0.71rem", color: "#766267", fontWeight: 600 }}>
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
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px dashed #d8c6b0",
                      borderRadius: 18,
                      padding: "28px 20px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      textAlign: "center",
                      gap: 8,
                    }}
                  >
                    <Star size={26} color="#d4961a" />
                    <strong style={{ fontSize: "0.96rem", color: "#1e0d12" }}>
                      Real Customer Reviews Appear Here
                    </strong>
                    <p style={{ margin: 0, fontSize: "0.83rem", color: "#766267", maxWidth: 380 }}>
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

        {/* ═══════════════ FULL-WIDTH VISUAL CTA BANNER ═══════════════ */}
        <section className="hm-cta-section">
          <div className="hm-container">
            <div className="hm-cta-banner">
              <img
                src={ctaKitchenBannerImg}
                alt="Curated wooden crate filled with kraft bags, golden oil bottle, lentils, basmati rice and spices"
                className="hm-cta-img"
                loading="lazy"
              />
              <div className="hm-cta-scrim" aria-hidden="true" />

              <div className="hm-cta-content">
                <div className="hm-eyebrow hm-eyebrow--dark">
                  <Heart size={12} />
                  <span>Made with care</span>
                </div>

                <h2 className="hm-cta-title">
                  Start your everyday shopping with <em>RAJBHOG</em>
                </h2>
                <p className="hm-cta-sub">
                  A modern neighbourhood kirana built on purity, honest pricing
                  and daily convenience for Indian households.
                </p>

                <div className="hm-cta-actions">
                  <button
                    type="button"
                    className="hm-btn hm-btn--gold"
                    onClick={scrollToCategories}
                  >
                    <span>Browse Categories</span>
                    <ArrowRight size={16} />
                  </button>
                  <Link to="/login" className="hm-btn hm-btn--ghost">
                    <span>Sign In with OTP</span>
                  </Link>
                </div>

                <div className="hm-cta-badges">
                  <span>
                    <Leaf size={13} /> 100% Pure
                  </span>
                  <span>
                    <BadgeCheck size={13} /> Quality Checked
                  </span>
                  <span>
                    <Truck size={13} /> Doorstep Delivery
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ FAQ ═══════════════ */}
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
