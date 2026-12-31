// src/pages/Home.jsx
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowRight,
  ArrowUp,
  Award,
  BadgeCheck,
  CheckCircle2,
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
  Play,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  Zap,
} from "lucide-react";

const CinematicIntro = lazy(() => import("../components/CinematicIntro"));
const ThreeHeroCanvas = lazy(() => import("../components/ThreeHeroCanvas"));
import { getCategories } from "../api/public/categoryApi";
import { getProductsByCategorySlug } from "../api/public/productApi";
import { getVariantsByProduct } from "../api/public/variantApi";
import { addToCart } from "../api/user/cartApi";
import { fetchPublicStoreReviews } from "../api/storeReviewApi";
import {
  subscribeVisitorLead,
  trackVisitorVisitOnce,
} from "../api/public/visitorApi";
import { usePageSeo } from "../utils/usePageSeo";
import Navbar from "../components/Navbar";
import PromoDiscountPopup from "../components/PromoDiscountPopup";
import { APP_BUILD_TITLE, APP_VERSION_FULL } from "../config/release";
import { openCookieSettingsModal } from "../utils/cookieManager";
import "../styles/Home.css";

/* ── Editorial feature images ── */
import heroEssentialsImg from "../assets/home/hero-essentials.webp";
import kitchenOilsImg from "../assets/home/kitchen-oils.webp";
import kitchenGrainsImg from "../assets/home/kitchen-grains.webp";
import kitchenSpicesImg from "../assets/home/kitchen-spices.webp";
import kitchenPantryImg from "../assets/home/kitchen-pantry.webp";

/* ── Optimized category thumbnails ── */
import spicesThumb from "../assets/home/categories/spices.webp";
import pulsesThumb from "../assets/home/categories/pulses.webp";
import oilsThumb from "../assets/home/categories/oils.webp";
import sugarThumb from "../assets/home/categories/sugar.webp";
import grainsThumb from "../assets/home/categories/grains.webp";
import pujaThumb from "../assets/home/categories/puja.webp";
import instantFoodThumb from "../assets/home/categories/instant-food.webp";
import dairyThumb from "../assets/home/categories/dairy.webp";
import dryFruitsThumb from "../assets/home/categories/dry-fruits.webp";
import snacksThumb from "../assets/home/categories/snacks.webp";
import beveragesThumb from "../assets/home/categories/beverages.webp";
import babyCareThumb from "../assets/home/categories/baby-care.webp";
import personalCareThumb from "../assets/home/categories/personal-care.webp";
import chocolatesThumb from "../assets/home/categories/chocolates.webp";
import householdThumb from "../assets/home/categories/household.webp";
import saucesThumb from "../assets/home/categories/sauces.webp";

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
    Icon: BadgeCheck,
    title: "Quality Products",
    desc: "Hand-selected grains, cold-pressed oils, and whole spices checked for everyday purity.",
    tone: "amber",
  },
  {
    Icon: ShoppingBag,
    title: "Everyday Essentials",
    desc: "16+ curated kitchen and household categories stocked fresh for Indian family cooking.",
    tone: "green",
  },
  {
    Icon: Zap,
    title: "Convenient Ordering",
    desc: "Sign in with passwordless OTP or Google and check out with UPI, Cards, Wallet, or COD.",
    tone: "blue",
  },
  {
    Icon: Truck,
    title: "Reliable Local Delivery",
    desc: "Same-day 10 km doorstep delivery across Nokha & Sasaram from 7:00 AM to 9:30 PM.",
    tone: "rose",
  },
  {
    Icon: Heart,
    title: "Customer-first Service",
    desc: "4-digit OTP handover security, live rider tracking, and instant wallet refunds.",
    tone: "amber",
  },
];

/* ── How ordering works (4-step Delivery Journey) ── */
const ORDER_STEPS = [
  {
    step: "01",
    Icon: ShoppingBag,
    title: "Browse products",
    desc: "Explore 16+ grocery aisles from pure desi ghee to whole spices.",
    detail: "16+ curated kirana aisles · Fresh daily stock",
  },
  {
    step: "02",
    Icon: Plus,
    title: "Add products to cart",
    desc: "Pick pack sizes and quantities with live stock availability.",
    detail: "Multiple pack sizes · Instant coupon & wallet savings",
  },
  {
    step: "03",
    Icon: CreditCard,
    title: "Place your order",
    desc: "Apply coupons and pay securely via UPI, Card, Wallet, or COD.",
    detail: "Protected by idempotent checkout · Zero double charges",
  },
  {
    step: "04",
    Icon: Truck,
    title: "Receive your delivery",
    desc: "Track your rider live within 10 km and verify with your 4-digit OTP.",
    detail: "Same-day 7:00 AM – 9:30 PM · 4-digit OTP handover",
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
  const [addedProductId, setAddedProductId] = useState(null);
  const [btnSuccessKey, setBtnSuccessKey] = useState(null);
  const [featuredQty, setFeaturedQty] = useState({});

  const flashButtonSuccess = (key) => {
    setBtnSuccessKey(key);
    window.setTimeout(() => {
      setBtnSuccessKey((prev) => (prev === key ? null : prev));
    }, 1100);
  };
  const [showIntro, setShowIntro] = useState(() => {
    try {
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      return !reduced && !sessionStorage.getItem("rb_intro_seen");
    } catch {
      return false;
    }
  });
  const [openFaq, setOpenFaq] = useState(0);
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [leadEmail, setLeadEmail] = useState("");
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadSubscribed, setLeadSubscribed] = useState(() => {
    try {
      return Boolean(localStorage.getItem("rb_lead_subscribed"));
    } catch {
      return false;
    }
  });
  const pageRef = useRef(null);
  const navigate = useNavigate();

  /* Scroll-triggered GSAP cinematic motion (lazy-loaded, reduced-motion safe) */
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;

    let ctx;
    let mm;
    let cancelled = false;
    const cleanups = [];

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !pageRef.current) return;
        gsap.registerPlugin(ScrollTrigger);
        mm = gsap.matchMedia();

        ctx = gsap.context(() => {
          // 1. Generic section reveals (Stagger Fade Up)
          gsap.utils.toArray(".hm-reveal").forEach((el) => {
            gsap.fromTo(
              el,
              { y: 24, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.68,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: el,
                  start: "top 88%",
                  once: true,
                },
              }
            );
          });

          // 2. MotionKit Hero Entrance (Text Reveal + Cinematic Mask)
          gsap.fromTo(
            ".hm-hero-copy > *",
            { y: 22, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.7,
              stagger: 0.08,
              ease: "power3.out",
              clearProps: "transform",
            }
          );

          gsap.fromTo(
            ".hm-float-card",
            { y: 18, scale: 0.92, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.65,
              stagger: 0.12,
              delay: 0.3,
              ease: "back.out(1.4)",
              clearProps: "transform",
            }
          );

          // 3. Stagger Scale Pop on Categories
          if (document.querySelector(".hm-cat-grid")) {
            gsap.fromTo(
              ".hm-cat-card",
              { scale: 0.92, y: 20, opacity: 0 },
              {
                scale: 1,
                y: 0,
                opacity: 1,
                duration: 0.55,
                stagger: { each: 0.04, from: "start" },
                ease: "back.out(1.3)",
                clearProps: "transform",
                scrollTrigger: {
                  trigger: ".hm-cat-grid",
                  start: "top 86%",
                  once: true,
                },
              }
            );
          }

          // 4. Stagger Grid Reveal on Featured Products
          if (document.querySelector(".hm-prod-grid")) {
            gsap.fromTo(
              ".hm-prod-card",
              { y: 26, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.62,
                stagger: 0.07,
                ease: "power3.out",
                clearProps: "transform",
                scrollTrigger: {
                  trigger: ".hm-prod-grid",
                  start: "top 86%",
                  once: true,
                },
              }
            );
          }

          // 5. Stagger Fade Up on Why Pillars (mobile + fallback) & 4-Step Delivery Journey
          if (document.querySelector(".hm-why-stack")) {
            gsap.utils.toArray(".hm-why-card-mk").forEach((card) => {
              gsap.fromTo(
                card,
                { y: 24, opacity: 0.35, scale: 0.97 },
                {
                  y: 0,
                  opacity: 1,
                  scale: 1,
                  duration: 0.55,
                  ease: "power2.out",
                  clearProps: "transform",
                  scrollTrigger: {
                    trigger: card,
                    start: "top 86%",
                    once: true,
                  },
                }
              );
            });
          }

          if (document.querySelector(".hm-steps-grid")) {
            gsap.fromTo(
              ".hm-step-card",
              { y: 22, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.58,
                stagger: 0.08,
                ease: "power3.out",
                clearProps: "transform",
                scrollTrigger: {
                  trigger: ".hm-steps-grid",
                  start: "top 86%",
                  once: true,
                },
              }
            );
          }

          // 6. MotionKit Vertical Scroll Path Progress (Desktop + Mobile)
          const vRoadWrap = document.querySelector(".hm-vroad-list");
          const vRoadFill = document.querySelector(".hm-vroad-fill");
          const vRoadRider = document.querySelector(".hm-vroad-rider");
          const vRoadCards = gsap.utils.toArray(".hm-vroad-card");
          const vRoadPctEl = document.querySelector(".hm-vroad-pct");
          const vRoadActiveEl = document.querySelector(".hm-vroad-active-step");

          if (vRoadWrap && vRoadFill && vRoadRider) {
            const updateVerticalRoad = (p) => {
              const clamped = Math.max(0, Math.min(1, p));
              vRoadFill.style.height = `${(clamped * 100).toFixed(1)}%`;
              vRoadRider.style.top = `${(clamped * 100).toFixed(1)}%`;

              if (vRoadPctEl) {
                vRoadPctEl.textContent = `${Math.round(clamped * 100)}% Covered`;
              }

              let activeIndex = 0;
              vRoadCards.forEach((card, i) => {
                const threshold =
                  i === 0 ? 0 : i / Math.max(1, vRoadCards.length - 1);
                const reached = clamped >= threshold - 0.06;
                card.classList.toggle("is-reached", reached);
                if (reached) activeIndex = i;
              });

              if (vRoadActiveEl && ORDER_STEPS[activeIndex]) {
                vRoadActiveEl.textContent = `Step ${ORDER_STEPS[activeIndex].step}: ${ORDER_STEPS[activeIndex].title}`;
              }
            };

            updateVerticalRoad(0.02);

            ScrollTrigger.create({
              trigger: vRoadWrap,
              start: "top 72%",
              end: "bottom 58%",
              scrub: 0.45,
              onUpdate: (self) => updateVerticalRoad(self.progress),
            });
          }

          // Desktop-only MotionKit presets (Parallax, Cinematic Mask, Focus Pull, 3D Tilt, Spotlight)
          mm.add("(min-width: 900px)", () => {
            gsap.fromTo(
              ".hm-hero-frame",
              { clipPath: "inset(0% 0% 100% 0%)" },
              {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 0.95,
                ease: "power4.out",
                clearProps: "clipPath",
              }
            );

            gsap.fromTo(
              ".hm-hero-img",
              { scale: 1.08 },
              {
                scale: 1,
                duration: 1.1,
                ease: "power3.out",
              }
            );

            gsap.to(".hm-hero-img", {
              yPercent: 10,
              ease: "none",
              scrollTrigger: {
                trigger: ".hm-hero",
                start: "top top",
                end: "bottom top",
                scrub: true,
              },
            });

            gsap.to(".hm-hero-watermark", {
              yPercent: -24,
              ease: "none",
              scrollTrigger: {
                trigger: ".hm-hero",
                start: "top top",
                end: "bottom top",
                scrub: true,
              },
            });

            gsap.to(".hm-story-frame--main", {
              yPercent: 6,
              ease: "none",
              scrollTrigger: {
                trigger: ".hm-story",
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            });

            gsap.to(".hm-story-frame--inset", {
              yPercent: -14,
              ease: "none",
              scrollTrigger: {
                trigger: ".hm-story",
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            });

            // Image Focus Pull on Editorial Commercial Photos
            if (document.querySelector(".hm-commercial-stage")) {
              gsap.fromTo(
                ".hm-commercial-photo img",
                { filter: "blur(8px)" },
                {
                  filter: "blur(0px)",
                  duration: 0.9,
                  stagger: 0.12,
                  ease: "power2.out",
                  clearProps: "filter",
                  scrollTrigger: {
                    trigger: ".hm-commercial-stage",
                    start: "top 82%",
                    once: true,
                  },
                }
              );
            }

            // MotionKit Image Inner Parallax (overscaled so image never leaves a gap)
            gsap.fromTo(
              ".hm-parallax-img",
              { yPercent: 6, scale: 1.18 },
              {
                yPercent: -6,
                scale: 1.18,
                ease: "none",
                scrollTrigger: {
                  trigger: ".hm-commercial",
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              }
            );

            // GSAP ScrollTrigger: Night -> Dawn -> Day transition as user scrolls
            const pageEl = pageRef.current;
            const skyBadge = document.querySelector(".hm-sky-phase-label");
            if (pageEl) {
              gsap.fromTo(
                pageEl,
                { backgroundColor: "#5E0B22" },
                {
                  backgroundColor: "#FAF6EE",
                  ease: "none",
                  scrollTrigger: {
                    trigger: ".hm-hero",
                    start: "top top",
                    end: "bottom+=220 top",
                    scrub: true,
                    onUpdate: (self) => {
                      if (!skyBadge) return;
                      const p = self.progress;
                      skyBadge.textContent =
                        p < 0.35 ? "Night · Fresh Stocking" : p < 0.72 ? "Dawn · 6:30 AM Prep" : "Day · 7:00 AM Open";
                    },
                  },
                }
              );

              gsap.fromTo(
                ".hm-hero-night-veil",
                { opacity: 0.92 },
                {
                  opacity: 0,
                  ease: "none",
                  scrollTrigger: {
                    trigger: ".hm-hero",
                    start: "top top",
                    end: "bottom+=180 top",
                    scrub: true,
                  },
                }
              );
            }

            // MotionKit Pinned Text Beside Cards for Why RAJBHOG
            if (
              document.querySelector(".hm-why-sticky") &&
              document.querySelector(".hm-why-stack")
            ) {
              ScrollTrigger.create({
                trigger: ".hm-why-sticky",
                start: "top top+=96",
                endTrigger: ".hm-why-stack",
                end: "bottom bottom",
                pin: true,
                pinSpacing: false,
              });
            }

            // MotionKit Pinned Left Header beside Vertical Scroll Path
            if (
              document.querySelector(".hm-vroad-aside") &&
              document.querySelector(".hm-vroad-list")
            ) {
              ScrollTrigger.create({
                trigger: ".hm-vroad-aside",
                start: "top top+=96",
                endTrigger: ".hm-vroad-list",
                end: "bottom bottom",
                pin: true,
                pinSpacing: false,
              });
            }

            // Stagger Clip Reveal on Promo Cards
            if (document.querySelector(".hm-promo-grid")) {
              gsap.fromTo(
                ".hm-promo-card",
                { clipPath: "inset(14% 0% 0% 0%)", opacity: 0 },
                {
                  clipPath: "inset(0% 0% 0% 0%)",
                  opacity: 1,
                  duration: 0.72,
                  stagger: 0.1,
                  ease: "power3.out",
                  clearProps: "clipPath",
                  scrollTrigger: {
                    trigger: ".hm-promo-grid",
                    start: "top 86%",
                    once: true,
                  },
                }
              );
            }

            // MotionKit 3D Tilt on Hero Frame (pointer devices only)
            const heroVisual = document.querySelector(".hm-hero-visual");
            const heroFrame = document.querySelector(".hm-hero-frame");
            if (
              heroVisual &&
              heroFrame &&
              window.matchMedia?.("(hover: hover)").matches
            ) {
              gsap.set(heroFrame, { transformPerspective: 1200 });
              const rotX = gsap.quickTo(heroFrame, "rotateX", {
                duration: 0.5,
                ease: "power3.out",
              });
              const rotY = gsap.quickTo(heroFrame, "rotateY", {
                duration: 0.5,
                ease: "power3.out",
              });

              const onMove = (e) => {
                const rect = heroVisual.getBoundingClientRect();
                const nx = (e.clientX - rect.left) / rect.width - 0.5;
                const ny = (e.clientY - rect.top) / rect.height - 0.5;
                rotX(-ny * 7);
                rotY(nx * 7);
              };
              const onLeave = () => {
                rotX(0);
                rotY(0);
              };
              heroVisual.addEventListener("pointermove", onMove);
              heroVisual.addEventListener("pointerleave", onLeave);
              cleanups.push(() => {
                heroVisual.removeEventListener("pointermove", onMove);
                heroVisual.removeEventListener("pointerleave", onLeave);
              });
            }

            // MotionKit Spotlight Reveal coordinates on Commercial Photos
            document.querySelectorAll(".hm-commercial-photo").forEach((card) => {
              const onSpot = (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
                card.style.setProperty("--my", `${e.clientY - rect.top}px`);
              };
              card.addEventListener("pointermove", onSpot);
              cleanups.push(() => card.removeEventListener("pointermove", onSpot));
            });
          });
        }, pageRef);
      }
    );

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      mm?.revert();
      ctx?.revert();
    };
  }, []);

  /* Track anonymous website visit once per session for marketing analytics */
  useEffect(() => {
    trackVisitorVisitOnce();
  }, []);

  const homeJsonLd = useMemo(() => {
    const graph = [
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a,
          },
        })),
      },
    ];
    if (storeReviewSummary.totalReviews > 0) {
      graph.push({
        "@type": "GroceryStore",
        name: "RAJBHOG",
        url: "https://rajbhog-store.netlify.app/",
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: Number(storeReviewSummary.averageRating || 0).toFixed(1),
          reviewCount: storeReviewSummary.totalReviews,
          bestRating: "5",
          worstRating: "1",
        },
      });
    }
    return { "@context": "https://schema.org", "@graph": graph };
  }, [storeReviewSummary.averageRating, storeReviewSummary.totalReviews]);

  usePageSeo({
    title: "RAJBHOG — Pure Indian Groceries & Neighbourhood Kirana | Nokha, Bihar",
    description:
      "Shop quality-checked staples, pure desi ghee, cold-pressed oils, whole spices, pulses, and dry fruits at RAJBHOG. Same-day 10 km delivery in Nokha & Sasaram (7:00 AM–9:30 PM IST).",
    path: "/",
    jsonLd: homeJsonLd,
  });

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
    const onNewReview = (e) => {
      const detail = e?.detail;
      if (detail?.rollbackId) {
        setStoreReviewSummary((prev) =>
          prev
            ? {
                ...prev,
                totalReviews: Math.max(0, Number(prev.totalReviews || 1) - 1),
                reviews: (prev.reviews || []).filter(
                  (r) => r.id !== detail.rollbackId,
                ),
              }
            : prev,
        );
        return;
      }
      if (detail?.optimistic) {
        setStoreReviewSummary((prev) =>
          prev
            ? {
                ...prev,
                totalReviews: Number(prev.totalReviews || 0) + 1,
                reviews: [detail, ...(prev.reviews || [])],
              }
            : prev,
        );
        return;
      }
      loadBrandReviews();
    };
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
    const qty = Math.max(1, Math.min(10, Number(featuredQty[product.id] || 1)));

    const token = localStorage.getItem("token");
    const isLoggedIn = token && token !== "undefined" && token !== "null";

    if (!isLoggedIn) {
      localStorage.setItem(
        "pendingCart",
        JSON.stringify({ productVariantId: variant.id, quantity: qty }),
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
        quantity: qty,
      });
      setAddedProductId(product.id);
      setTimeout(() => setAddedProductId((prev) => (prev === product.id ? null : prev)), 1600);
      toast.success(`Added ${qty} × ${product.name} to cart`);
    } catch {
      toast.error("Failed to add item to cart");
    } finally {
      setAddingProductId(null);
    }
  };

  const updateFeaturedQty = (e, productId, delta, maxStock) => {
    e.stopPropagation();
    setFeaturedQty((prev) => {
      const cur = Number(prev[productId] || 1);
      const next = Math.max(1, Math.min(Math.min(10, maxStock || 10), cur + delta));
      return { ...prev, [productId]: next };
    });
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
    <div ref={pageRef} className="hm-page">
      {showIntro && (
        <Suspense fallback={null}>
          <CinematicIntro onComplete={() => setShowIntro(false)} />
        </Suspense>
      )}
      <a href="#main-content" className="hm-skip-link">
        Skip to main content
      </a>
      <Navbar />

      <main id="main-content" className="hm-main">
        {/* ═══════════════ 1. CINEMATIC THREE.JS NIGHT-TO-DAY HERO ═══════════════ */}
        <section className="hm-hero hm-hero--compact">
          <div className="hm-hero-night-veil" aria-hidden="true" />
          <Suspense fallback={null}>
            <ThreeHeroCanvas className="hm-three-hero" />
          </Suspense>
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
                <Sparkles size={16} />
                <span className="hm-sky-phase-label">Night · Fresh Stocking</span>
              </div>

              <h1 id="hero-heading" className="hm-hero-title">
                Pure{" "}
                <em className="hm-hero-accent">Kirana</em>
              </h1>

              <p className="hm-hero-sub">
                Everyday essentials delivered from Nokha to your kitchen.
              </p>

              <div className="hm-hero-actions">
                <button
                  type="button"
                  className={`hm-btn hm-btn--gold ${btnSuccessKey === "explore" ? "is-success" : ""}`}
                  onClick={() => {
                    flashButtonSuccess("explore");
                    scrollToCategories();
                  }}
                >
                  <span>{btnSuccessKey === "explore" ? "Scrolling ✓" : "Explore"}</span>
                  <ArrowRight size={18} />
                </button>
                <button
                  type="button"
                  className={`hm-btn hm-btn--outline-gold ${btnSuccessKey === "shop" ? "is-success" : ""}`}
                  onClick={() => {
                    flashButtonSuccess("shop");
                    navigate("/products/edible-oils-ghee");
                  }}
                >
                  <span>{btnSuccessKey === "shop" ? "Opening ✓" : "Shop Now"}</span>
                </button>
                <button
                  type="button"
                  className={`hm-btn hm-btn--ghost-light ${btnSuccessKey === "film" ? "is-success" : ""}`}
                  onClick={() => {
                    flashButtonSuccess("film");
                    setShowIntro(true);
                  }}
                  aria-label="Replay cinematic brand introduction"
                >
                  <Play size={16} />
                  <span>{btnSuccessKey === "film" ? "Playing ✓" : "Brand Film"}</span>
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
                  width={960}
                  height={720}
                  loading="eager"
                  fetchPriority="high"
                  decoding="sync"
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

        {/* ═══════════════ 2. BRAND STORY ═══════════════ */}
        <section className="hm-story hm-reveal" aria-labelledby="story-heading">
          <div className="hm-container hm-story-grid">
            <div className="hm-story-copy">
              <div className="hm-eyebrow">
                <Heart size={12} />
                <span>Our Heritage</span>
              </div>
              <h2 id="story-heading" className="hm-section-title">
                More Than Groceries. A Promise of <em>Goodness.</em>
              </h2>
              <p className="hm-story-lead">
                Every Indian kitchen deserves ingredients that smell of harvest,
                purity, and care. At RAJBHOG, we hand-check staples each morning
                so your family receives the exact quality you would pick
                yourself.
              </p>
              <div className="hm-story-points">
                <div>
                  <strong>Quality &amp; Freshness</strong>
                  <span>Verified stocks rotated daily — never stale.</span>
                </div>
                <div>
                  <strong>Family Convenience</strong>
                  <span>16+ aisles ordered in under two minutes.</span>
                </div>
                <div>
                  <strong>Care in Every Delivery</strong>
                  <span>4-digit OTP handover within 10 km of Nokha.</span>
                </div>
              </div>
            </div>
            <div className="hm-story-visual">
              <div className="hm-story-frame hm-story-frame--main">
                <img
                  src={kitchenPantryImg}
                  alt="RAJBHOG handpicked Indian pantry staples and pulses"
                  width={540}
                  height={400}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="hm-story-frame hm-story-frame--inset">
                <img
                  src={kitchenSpicesImg}
                  alt="Freshly ground Indian spices and whole masalas"
                  width={320}
                  height={240}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ 3. CATEGORIES (COMPACT) ═══════════════ */}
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
                <h2 id="categories-heading" className="hm-section-title">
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
                    <img
                      src={cat.image}
                      alt={`${cat.title} grocery essentials`}
                      width={160}
                      height={160}
                      loading="lazy"
                      decoding="async"
                    />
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
                  <h2 id="featured-heading" className="hm-section-title">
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
                  const stockNum = Number(v?.stock || 0);
                  const outOfStock = !v || stockNum <= 0;
                  const busy = addingProductId === product.id;
                  const justAdded = addedProductId === product.id;
                  const qty = Number(featuredQty[product.id] || 1);
                  const origPrice = Number(v?.mrp || v?.originalPrice || 0);
                  const salePrice = Number(v?.price || 0);
                  const discountPct =
                    origPrice > salePrice && salePrice > 0
                      ? Math.round(((origPrice - salePrice) / origPrice) * 100)
                      : 0;

                  return (
                    <article
                      key={product.id ?? product.slug}
                      className="hm-prod-card hm-reveal"
                      onClick={() => navigate(`/product/${product.slug}`)}
                    >
                      <div className="hm-prod-media">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            width={320}
                            height={240}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="hm-prod-empty">
                            <Package size={32} />
                          </div>
                        )}
                        <span className={`hm-prod-pill ${outOfStock ? "is-out" : ""}`}>
                          {outOfStock ? "Out of stock" : "In Stock"}
                        </span>
                        {discountPct > 0 && (
                          <span className="hm-prod-discount">
                            {discountPct}% OFF
                          </span>
                        )}
                      </div>
                      <div className="hm-prod-body">
                        <h3>{product.name}</h3>
                        {v ? (
                          <div className="hm-prod-meta">
                            <span className="hm-prod-size">{v.unit}</span>
                            <div className="hm-prod-pricing">
                              {origPrice > salePrice && (
                                <span className="hm-prod-mrp">
                                  ₹{origPrice.toLocaleString("en-IN")}
                                </span>
                              )}
                              <strong className="hm-prod-price">
                                ₹{salePrice.toLocaleString("en-IN")}
                              </strong>
                            </div>
                          </div>
                        ) : (
                          product.description && <p>{product.description}</p>
                        )}
                        <div className="hm-prod-actions">
                          {v ? (
                            <div className="hm-prod-action-row">
                              {!outOfStock && (
                                <div
                                  className="hm-prod-qty"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    aria-label="Decrease quantity"
                                    onClick={(e) => updateFeaturedQty(e, product.id, -1, stockNum)}
                                    disabled={qty <= 1}
                                  >
                                    <Minus size={12} />
                                  </button>
                                  <span>{qty}</span>
                                  <button
                                    type="button"
                                    aria-label="Increase quantity"
                                    onClick={(e) => updateFeaturedQty(e, product.id, 1, stockNum)}
                                    disabled={qty >= Math.min(10, stockNum)}
                                  >
                                    <Plus size={12} />
                                  </button>
                                </div>
                              )}
                              <button
                                type="button"
                                className={`hm-prod-add-btn ${justAdded ? "is-added" : ""}`}
                                disabled={outOfStock || busy}
                                onClick={(e) => handleAddFeaturedToCart(e, product)}
                              >
                                {justAdded ? (
                                  <>
                                    <CheckCircle2 size={14} />
                                    <span>Added</span>
                                  </>
                                ) : (
                                  <>
                                    <ShoppingBag size={14} />
                                    <span>
                                      {busy
                                        ? "Adding…"
                                        : outOfStock
                                          ? "Out of stock"
                                          : "Add to Cart"}
                                    </span>
                                  </>
                                )}
                              </button>
                            </div>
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

        {/* ═══════════════ 4B. CINEMATIC PRODUCT ADVERTISEMENT ═══════════════ */}
        <section className="hm-commercial" aria-labelledby="commercial-heading">
          <div className="hm-container hm-commercial-grid">
            <div className="hm-commercial-copy hm-reveal">
              <div className="hm-eyebrow hm-eyebrow--dark">
                <Flame size={12} />
                <span>Macro Craft &amp; Purity</span>
              </div>
              <h2 id="commercial-heading" className="hm-commercial-title">
                Quality You Can Taste. <em>Care You Can Trust.</em>
              </h2>
              <p className="hm-commercial-sub">
                From golden cold-pressed mustard oil and sun-dried whole red
                chillies to aged aromatic basmati — every pack is sealed fresh
                and verified before it leaves our Nokha store.
              </p>
              <div className="hm-commercial-tags">
                <span>Golden Mustard Oil</span>
                <span>Whole Spices &amp; Turmeric</span>
                <span>Aged Basmati Grains</span>
                <span>Stone-Ground Atta</span>
              </div>
            </div>
            <div className="hm-commercial-stage">
              <div className="hm-commercial-photo hm-commercial-photo--tall">
                <img
                  src={kitchenGrainsImg}
                  alt="Falling basmati rice grains and everyday pulses"
                  className="hm-parallax-img"
                  width={420}
                  height={500}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="hm-commercial-photo hm-commercial-photo--top">
                <img
                  src={kitchenOilsImg}
                  alt="Golden cold-pressed mustard oil and pure desi ghee"
                  width={360}
                  height={240}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="hm-commercial-photo hm-commercial-photo--bot">
                <img
                  src={kitchenSpicesImg}
                  alt="Red chilli, turmeric, and coriander spices"
                  width={360}
                  height={240}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </section>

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
                    alt={`${item.title} — ${item.offer}`}
                    className="hm-promo-img"
                    width={480}
                    height={320}
                    loading="lazy"
                    decoding="async"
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
        <section id="why-rajbhog" className="hm-why">
          <span className="hm-bg-word hm-bg-word--why" aria-hidden="true">
            PURITY &amp; TRUST
          </span>
          <div className="hm-container hm-layer-front">
            <div className="hm-why-split">
              <div className="hm-why-sticky">
                <div className="hm-eyebrow">
                  <Award size={12} />
                  <span>Our Promise</span>
                </div>
                <h2 id="why-heading" className="hm-section-title">
                  Why families choose <em>RAJBHOG</em>
                </h2>
                <p className="hm-section-sub">
                  Traditional kirana warmth paired with quick, transparent
                  ordering and verified doorstep delivery across Nokha &amp;
                  Sasaram.
                </p>
                <div className="hm-why-pledge">
                  <div className="hm-why-pledge-row">
                    <CheckCircle2 size={15} />
                    <span>Freshness checked before every dispatch</span>
                  </div>
                  <div className="hm-why-pledge-row">
                    <Clock size={15} />
                    <span>Same-day delivery · 7:00 AM – 9:30 PM</span>
                  </div>
                  <div className="hm-why-pledge-row">
                    <ShieldCheck size={15} />
                    <span>4-digit OTP verified handover</span>
                  </div>
                </div>
              </div>

              <div className="hm-why-stack">
                {WHY_PILLARS.map((item, idx) => {
                  const Icon = item.Icon;
                  const num = String(idx + 1).padStart(2, "0");
                  return (
                    <article
                      key={item.title}
                      className={`hm-why-card-mk hm-why-card--${item.tone}`}
                    >
                      <div className="hm-why-card-mk-top">
                        <div className="hm-why-icon">
                          <Icon size={20} />
                        </div>
                        <span className="hm-why-num">{num}</span>
                      </div>
                      <div className="hm-why-card-mk-body">
                        <h3>{item.title}</h3>
                        <p>{item.desc}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className="hm-steps-wrap">
              <div className="hm-vroad-split">
                <div className="hm-vroad-aside">
                  <div className="hm-eyebrow">
                    <Truck size={12} />
                    <span>Delivery Journey</span>
                  </div>
                  <h3 className="hm-vroad-title">
                    Your Daily Essentials, <em>Just a Few Clicks Away.</em>
                  </h3>
                  <p className="hm-vroad-sub">
                    Follow the vertical route from our shelves in Nokha straight
                    to your kitchen door.
                  </p>
                  <div className="hm-vroad-status">
                    <span className="hm-vroad-pct">0% Covered</span>
                    <span className="hm-vroad-active-step">
                      Step 01: Browse products
                    </span>
                  </div>
                </div>

                <div className="hm-vroad-list">
                  <div className="hm-vroad-rail" aria-hidden="true">
                    <div className="hm-vroad-rail-track" />
                    <div className="hm-vroad-fill" />
                    <div className="hm-vroad-rider">
                      <Truck size={16} />
                    </div>
                  </div>

                  <div className="hm-vroad-cards">
                    {ORDER_STEPS.map((item) => {
                      const Icon = item.Icon;
                      return (
                        <article key={item.step} className="hm-vroad-card">
                          <span className="hm-vroad-dot" aria-hidden="true">
                            {item.step}
                          </span>
                          <div className="hm-vroad-card-head">
                            <span className="hm-step-num">STEP {item.step}</span>
                            <span className="hm-step-icon">
                              <Icon size={16} />
                            </span>
                          </div>
                          <h4 id={`step-${item.step}`}>{item.title}</h4>
                          <p className="hm-vroad-desc">{item.desc}</p>
                          <div className="hm-vroad-detail">
                            <CheckCircle2 size={13} />
                            <span>{item.detail}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Structured AEO / GEO Answer Guide: SaaS Stepper, Feature Tiles & Comparison Matrix */}
            <div className="hm-aeo-guide">
              <div className="hm-aeo-card">
                <div className="hm-aeo-card-head">
                  <span className="hm-aeo-head-icon" aria-hidden="true">
                    <ShoppingBag size={17} />
                  </span>
                  <div>
                    <span className="hm-aeo-kicker">3-Step Quick Order</span>
                    <h3 id="how-to-order" className="hm-aeo-heading">
                      How do I order groceries from RAJBHOG?
                    </h3>
                  </div>
                </div>
                <p className="hm-answer-summary">
                  RAJBHOG is a local kirana delivery store in Nokha and Sasaram. You can order pure Indian staples, desi ghee, oils, and spices online in under two minutes and receive verified same-day doorstep delivery between 7:00 AM and 9:30 PM IST.
                </p>
                <ol className="hm-how-ol">
                  <li>
                    <span className="hm-how-step">1</span>
                    <div className="hm-how-copy">
                      <strong>Pick from 16 grocery aisles</strong>
                      <span>Browse pure staples, oils, spices, and packs and add them to your cart.</span>
                    </div>
                  </li>
                  <li>
                    <span className="hm-how-step">2</span>
                    <div className="hm-how-copy">
                      <strong>Sign in with OTP &amp; pay your way</strong>
                      <span>Use 6-digit Email OTP or Google and choose UPI, Card, Wallet, or Cash on Delivery.</span>
                    </div>
                  </li>
                  <li>
                    <span className="hm-how-step">3</span>
                    <div className="hm-how-copy">
                      <strong>Track live &amp; verify with 4-digit OTP</strong>
                      <span>Follow your rider within 10 km and confirm handover with your delivery OTP.</span>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="hm-aeo-card">
                <div className="hm-aeo-card-head">
                  <span className="hm-aeo-head-icon hm-aeo-head-icon--gold" aria-hidden="true">
                    <MapPin size={17} />
                  </span>
                  <div>
                    <span className="hm-aeo-kicker">Nokha &amp; Sasaram Coverage</span>
                    <h3 id="what-is-rajbhog" className="hm-aeo-heading">
                      What does RAJBHOG deliver in Nokha and Sasaram?
                    </h3>
                  </div>
                </div>
                <p className="hm-answer-summary">
                  RAJBHOG delivers over 16 everyday Indian kitchen categories within a 10 km radius of Nokha, Bihar. Every order is checked before dispatch so families receive fresh, unadulterated staples at honest neighbourhood rates.
                </p>
                <dl className="hm-aeo-dl">
                  <div className="hm-aeo-dl-item">
                    <span className="hm-aeo-dl-ico" aria-hidden="true">
                      <Package size={16} />
                    </span>
                    <div>
                      <dt>Pure Kirana Staples</dt>
                      <dd>Pure desi ghee, cold-pressed mustard oil, stone-ground atta, basmati rice, whole spices, and dals.</dd>
                    </div>
                  </div>
                  <div className="hm-aeo-dl-item">
                    <span className="hm-aeo-dl-ico" aria-hidden="true">
                      <Truck size={16} />
                    </span>
                    <div>
                      <dt>10 km Local Delivery</dt>
                      <dd>Same-day doorstep service across Nokha, Sasaram, and nearby Rohtas neighbourhoods from 7:00 AM to 9:30 PM.</dd>
                    </div>
                  </div>
                  <div className="hm-aeo-dl-item">
                    <span className="hm-aeo-dl-ico" aria-hidden="true">
                      <ShieldCheck size={16} />
                    </span>
                    <div>
                      <dt>OTP-Verified Handover</dt>
                      <dd>Every out-for-delivery order generates a 4-digit customer OTP so handovers stay secure and accurate.</dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="hm-aeo-card hm-aeo-card--wide">
                <div className="hm-aeo-wide-head">
                  <div>
                    <span className="hm-aeo-kicker">Store Comparison</span>
                    <h3 id="delivery-comparison" className="hm-aeo-heading">
                      How does RAJBHOG compare for daily kirana delivery?
                    </h3>
                  </div>
                  <p className="hm-answer-summary hm-answer-summary--wide">
                    Unlike unverified walk-in listings or out-of-town apps, RAJBHOG pairs local Nokha shelf freshness with live rider tracking, flexible UPI or Cash on Delivery payments, and instant wallet refunds on cancellations.
                  </p>
                </div>
                <div className="hm-aeo-table-wrap">
                  <table className="hm-aeo-table">
                    <thead>
                      <tr>
                        <th scope="col">Service Feature</th>
                        <th scope="col" className="hm-aeo-col-brand">
                          <span className="hm-aeo-brand-pill">RAJBHOG Local Store</span>
                        </th>
                        <th scope="col">Standard Walk-In</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="hm-aeo-feat">Service Hours</td>
                        <td className="hm-aeo-col-brand">
                          <span className="hm-aeo-check"><CheckCircle2 size={14} /> 7:00 AM – 9:30 PM daily</span>
                        </td>
                        <td className="hm-aeo-muted">Irregular shop timings</td>
                      </tr>
                      <tr>
                        <td className="hm-aeo-feat">Delivery Radius</td>
                        <td className="hm-aeo-col-brand">
                          <span className="hm-aeo-check"><CheckCircle2 size={14} /> Live GPS check within 10 km</span>
                        </td>
                        <td className="hm-aeo-muted">Self-pickup only</td>
                      </tr>
                      <tr>
                        <td className="hm-aeo-feat">Payment Modes</td>
                        <td className="hm-aeo-col-brand">
                          <span className="hm-aeo-check"><CheckCircle2 size={14} /> UPI, Cards, Wallet &amp; COD</span>
                        </td>
                        <td className="hm-aeo-muted">Cash only at counter</td>
                      </tr>
                      <tr>
                        <td className="hm-aeo-feat">Handover Security</td>
                        <td className="hm-aeo-col-brand">
                          <span className="hm-aeo-check"><CheckCircle2 size={14} /> 4-digit OTP &amp; live rider map</span>
                        </td>
                        <td className="hm-aeo-muted">No order tracking</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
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
              <h2 id="reviews-heading" className="hm-section-title">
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
                <nav aria-label="Breadcrumb" className="hm-breadcrumb">
                  <ol>
                    <li>
                      <Link to="/">Home</Link>
                    </li>
                    <li aria-current="page">Nokha &amp; Sasaram Store</li>
                  </ol>
                </nav>
                <div className="hm-eyebrow">
                  <MapPin size={12} />
                  <span>From Nokha, with Purity</span>
                </div>
                <h2 id="store-heading" className="hm-section-title">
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
              <h2 id="faq-heading" className="hm-section-title">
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
          {/* SaaS-style Email Subscribe Bar */}
          <div className="hm-footer-subscribe">
            <div className="hm-footer-subscribe-copy">
              <p className="hm-footer-subscribe-title">Stay updated with RAJBHOG offers</p>
              <p>Get festival sales, new arrivals &amp; coupon codes in your inbox.</p>
            </div>

            {leadSubscribed ? (
              <div className="hm-footer-subscribe-done" role="status">
                <BadgeCheck size={17} />
                <span>Subscribed! Check your inbox for exclusive offers.</span>
              </div>
            ) : (
              <form
                id="newsletter-form"
                name="subscribeNewsletter"
                toolname="subscribeNewsletter"
                tooldescription="Subscribe to RAJBHOG festival offers and grocery updates"
                className="hm-footer-subscribe-form"
                noValidate
                onSubmit={async (e) => {
                  e.preventDefault();
                  const email = leadEmail.trim();
                  if (!email) {
                    toast.error("Please enter your email address.");
                    return;
                  }
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                    toast.error("Please enter a valid email address (e.g. name@example.com).");
                    return;
                  }
                  try {
                    setLeadSubmitting(true);
                    const res = await subscribeVisitorLead({ email });
                    try {
                      localStorage.setItem("rb_lead_subscribed", "1");
                    } catch {
                      // ignore
                    }
                    setLeadSubscribed(true);
                    setLeadEmail("");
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
                <div className="hm-footer-subscribe-box">
                  <Mail size={15} className="hm-footer-subscribe-ico" aria-hidden="true" />
                  <input
                    id="newsletter-email"
                    name="email"
                    type="email"
                    placeholder="Enter your email"
                    aria-label="Email address for offers"
                    toolparamdescription="Customer email address"
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    className="hm-footer-subscribe-input"
                  />
                  <button
                    type="submit"
                    className="hm-footer-subscribe-btn"
                    disabled={leadSubmitting}
                  >
                    {leadSubmitting ? "Subscribing…" : "Subscribe"}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="hm-footer-grid">
            {/* Brand column */}
            <div className="hm-footer-brand">
              <div className="hm-footer-logo">
                <span className="hm-footer-emblem" aria-hidden="true">
                  <img
                    src="/rajbhog-brand-logo.png"
                    alt="RAJBHOG"
                    width={60}
                    height={60}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain",
                      display: "block",
                    }}
                  />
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
                <p className="hm-footer-col-title">Shop Aisles</p>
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
                <p className="hm-footer-col-title">Explore</p>
                <ul className="hm-footer-links">
                  <li>
                    <Link to="/">Home</Link>
                  </li>
                  <li>
                    <a href="#why-rajbhog">About RAJBHOG</a>
                  </li>
                  <li>
                    <Link to="/contact">Contact Us</Link>
                  </li>
                  <li>
                    <Link to="/privacy-policy">Privacy Policy</Link>
                  </li>
                  <li>
                    <Link to="/terms">Terms &amp; Conditions</Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={openCookieSettingsModal}
                    >
                      Cookie Settings
                    </button>
                  </li>
                  <li>
                    <a href="/sitemap.xml">Sitemap</a>
                  </li>
                </ul>
              </div>
            </div>

            {/* Contact column */}
            <div className="hm-footer-col hm-footer-contact-col">
              <p className="hm-footer-col-title">Visit &amp; Contact</p>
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
            <span className="hm-footer-origin" title={APP_BUILD_TITLE}>
              App {APP_VERSION_FULL}
            </span>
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
        <h3 id={`faq-q-${idx + 1}`} className="hm-faq-q-text">
          {item.q}
        </h3>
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
