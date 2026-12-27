import { useEffect, useRef, useState } from "react";
import { ArrowRight, Sparkles, Volume2, VolumeX } from "lucide-react";
import kitchenGrainsImg from "../assets/home/kitchen-grains.webp";
import kitchenSpicesImg from "../assets/home/kitchen-spices.webp";
import kitchenOilsImg from "../assets/home/kitchen-oils.webp";
import "../styles/CinematicIntro.css";

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 94}%`,
  top: `${(i * 29 + 11) % 88}%`,
  size: `${3 + (i % 4) * 2}px`,
  delay: `${(i % 6) * 0.35}s`,
  dur: `${3.5 + (i % 4) * 0.9}s`,
}));

export default function CinematicIntro({ onComplete }) {
  const rootRef = useRef(null);
  const [exiting, setExiting] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const audioCtxRef = useRef(null);

  const finishIntro = () => {
    if (exiting) return;
    setExiting(true);
    try {
      sessionStorage.setItem("rb_intro_seen", "1");
    } catch {
      // ignore storage errors
    }
    setTimeout(() => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
      onComplete?.();
    }, 520);
  };

  const toggleSound = () => {
    if (soundOn) {
      setSoundOn(false);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(196, ctx.currentTime); // warm G3 drone
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 6.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 6.8);
      setSoundOn(true);
    } catch {
      // ignore audio context errors
    }
  };

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onComplete?.();
      return undefined;
    }

    let ctx;
    let cancelled = false;

    import("gsap").then(({ default: gsap }) => {
      if (cancelled || !rootRef.current) return;
      ctx = gsap.context(() => {
        const tl = gsap.timeline({
          onComplete: () => finishIntro(),
        });

        // Scene 1: Atmospheric Opening
        tl.fromTo(
          ".rbci-s1",
          { opacity: 0, scale: 0.96 },
          { opacity: 1, scale: 1, duration: 0.8, ease: "power3.out" }
        )
          .fromTo(
            ".rbci-s1-line",
            { y: 22, opacity: 0 },
            { y: 0, opacity: 1, stagger: 0.14, duration: 0.65, ease: "power3.out" },
            "-=0.4"
          )
          .to(".rbci-s1", { opacity: 0, scale: 1.04, duration: 0.55, ease: "power2.in" }, "+=0.65");

        // Scene 2: Ingredient Cinematography
        tl.fromTo(
          ".rbci-s2",
          { opacity: 0 },
          { opacity: 1, duration: 0.55, ease: "power2.out" },
          "-=0.2"
        )
          .fromTo(
            ".rbci-ing-card",
            { y: 40, opacity: 0, scale: 0.92 },
            { y: 0, opacity: 1, scale: 1, stagger: 0.16, duration: 0.7, ease: "power3.out" },
            "-=0.3"
          )
          .to(".rbci-ing-img", { scale: 1.08, duration: 1.6, ease: "none" }, "-=0.5")
          .to(".rbci-s2", { opacity: 0, scale: 0.96, duration: 0.55, ease: "power2.in" });

        // Scene 3: Brand Reveal + Light Sweep
        tl.fromTo(
          ".rbci-s3",
          { opacity: 0, scale: 0.92 },
          { opacity: 1, scale: 1, duration: 0.7, ease: "power3.out" },
          "-=0.2"
        )
          .fromTo(
            ".rbci-logo-sweep",
            { x: "-130%" },
            { x: "180%", duration: 1.1, ease: "power2.inOut" },
            "-=0.3"
          )
          .fromTo(
            ".rbci-brand-reveal",
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, stagger: 0.14, duration: 0.6, ease: "power3.out" },
            "-=0.8"
          )
          // Scene 4: Camera moves smoothly through into shopping
          .to(".rbci-s3", { scale: 1.08, opacity: 0, duration: 0.65, ease: "power2.in" }, "+=0.75");
      }, rootRef);
    });

    const onKey = (e) => {
      if (e.key === "Escape") finishIntro();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
      ctx?.revert();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={rootRef}
      className={`rbci-overlay ${exiting ? "is-exiting" : ""}`}
      role="dialog"
      aria-label="RAJBHOG Brand Introduction"
    >
      {/* Floating golden spice particles */}
      <div className="rbci-particles" aria-hidden="true">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className="rbci-particle"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              animationDuration: p.dur,
            }}
          />
        ))}
      </div>

      {/* Top Controls */}
      <div className="rbci-controls">
        <button
          type="button"
          className="rbci-ctrl-btn"
          onClick={toggleSound}
          aria-label={soundOn ? "Mute ambient chime" : "Enable ambient chime"}
        >
          {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <span>{soundOn ? "Sound On" : "Sound Off"}</span>
        </button>

        <button
          type="button"
          className="rbci-ctrl-btn rbci-skip-btn"
          onClick={finishIntro}
        >
          <span>Skip Intro</span>
          <ArrowRight size={15} />
        </button>
      </div>

      {/* Scene 1: Atmospheric Opening */}
      <div className="rbci-scene rbci-s1">
        <span className="rbci-pill rbci-s1-line">
          <Sparkles size={13} /> Nokha · Sasaram · Bihar
        </span>
        <h2 className="rbci-display rbci-s1-line">
          Purity Has a <em>Home.</em>
        </h2>
        <p className="rbci-sub rbci-s1-line">
          Traditional Indian trust, crafted for today&rsquo;s family kitchen.
        </p>
      </div>

      {/* Scene 2: Ingredient Cinematography */}
      <div className="rbci-scene rbci-s2">
        <p className="rbci-ing-kicker">Handpicked Every Morning</p>
        <div className="rbci-ing-grid">
          <div className="rbci-ing-card">
            <img src={kitchenGrainsImg} alt="Aged basmati rice and grains" className="rbci-ing-img" />
            <span>Aged Rice &amp; Atta</span>
          </div>
          <div className="rbci-ing-card">
            <img src={kitchenSpicesImg} alt="Whole red chilli, turmeric, and coriander spices" className="rbci-ing-img" />
            <span>Aromatic Spices</span>
          </div>
          <div className="rbci-ing-card">
            <img src={kitchenOilsImg} alt="Golden mustard oil and pure desi ghee" className="rbci-ing-img" />
            <span>Golden Oils &amp; Ghee</span>
          </div>
        </div>
      </div>

      {/* Scene 3 & 4: Brand Reveal */}
      <div className="rbci-scene rbci-s3">
        <div className="rbci-logo-wrap">
          <img
            src="/rajbhog-brand-logo.png"
            alt="RAJBHOG brand logo"
            className="rbci-logo"
            width={140}
            height={140}
          />
          <span className="rbci-logo-sweep" aria-hidden="true" />
        </div>
        <div className="rbci-wordmark rbci-brand-reveal">
          <span>RAJ</span>
          <span className="is-gold">BHOG</span>
        </div>
        <p className="rbci-tagline rbci-brand-reveal">
          Everyday Kirana, Delivered with Care.
        </p>
        <p className="rbci-hindi rbci-brand-reveal">जो भी खाए, दोस्त बन जाए</p>
      </div>
    </div>
  );
}
