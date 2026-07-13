"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, type Easing } from "framer-motion";
import { KUNEFE_DATA } from "@/data/kunefe";
import Navbar from "./Navbar";
import Particles from "./Particles";

type Direction = "next" | "prev";

const EASE_OUT: Easing = [0.22, 1, 0.36, 1];
const EASE_IN: Easing = "easeIn";
const EASE_IN_OUT: Easing = "easeInOut";

// Layer 3 — tabak: dönerek + ölçeklenerek giriş/çıkış
const plateVariants = {
  enter: (dir: Direction) => ({
    rotate: dir === "next" ? -140 : 140,
    scale: 0.55,
    opacity: 0,
  }),
  center: {
    rotate: 0,
    scale: 1,
    opacity: 1,
    transition: { duration: 0.75, ease: EASE_OUT },
  },
  exit: (dir: Direction) => ({
    rotate: dir === "next" ? 140 : -140,
    scale: 0.55,
    opacity: 0,
    transition: { duration: 0.5, ease: EASE_IN },
  }),
};

// Layer 2 — dev arka plan yazısı: dikey kayma
const bgTextVariants = {
  enter: (dir: Direction) => ({ y: dir === "next" ? "110%" : "-110%", opacity: 0 }),
  center: { y: "0%", opacity: 1, transition: { duration: 0.7, ease: EASE_OUT } },
  exit: (dir: Direction) => ({
    y: dir === "next" ? "-110%" : "110%",
    opacity: 0,
    transition: { duration: 0.55, ease: EASE_IN },
  }),
};

// Layer 4 — ürün metni: yatay kayma
const detailVariants = {
  enter: (dir: Direction) => ({ x: dir === "next" ? 40 : -40, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.5, ease: EASE_OUT, delay: 0.1 } },
  exit: (dir: Direction) => ({
    x: dir === "next" ? -40 : 40,
    opacity: 0,
    transition: { duration: 0.3, ease: EASE_IN },
  }),
};

export default function KunefeShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<Direction>("next");
  const [isAnimating, setIsAnimating] = useState(false);

  const active = KUNEFE_DATA[activeIndex];
  const total = KUNEFE_DATA.length;

  const paginate = useCallback(
    (dir: Direction) => {
      // Click-spam koruması: animasyon biterken yeni geçişe izin verme
      if (isAnimating) return;
      setIsAnimating(true);
      setDirection(dir);
      setActiveIndex((prev) =>
        dir === "next" ? (prev + 1) % total : (prev - 1 + total) % total,
      );
    },
    [isAnimating, total],
  );

  // Klavye okları
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") paginate("next");
      if (e.key === "ArrowLeft") paginate("prev");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paginate]);

  // Mobil için dokunmatik kaydırma (swipe)
  const touchStartX = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 50) paginate(delta < 0 ? "next" : "prev");
    touchStartX.current = null;
  };

  return (
    <motion.main
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      // Layer 1 — derin arka plan: hex rengi YUMUŞAK interpolasyon
      animate={{ backgroundColor: active.bgHex }}
      transition={{ duration: 0.8, ease: EASE_IN_OUT }}
      style={{ backgroundColor: active.bgHex }}
      className="h-dvh-safe relative w-screen select-none overflow-hidden"
    >
      <Navbar />

      {/* Layer 2 — dev arka plan tipografisi (tıklamaları geçirir) */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.h2
            key={active.id}
            custom={direction}
            variants={bgTextVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className={`whitespace-nowrap font-display text-[26vw] font-black uppercase leading-none tracking-tighter ${active.bgTextColor}`}
          >
            {active.name}
          </motion.h2>
        </AnimatePresence>
      </div>

      {/* Layer 3 — merkezdeki kahraman tabak */}
      <div className="absolute inset-0 z-20 flex items-center justify-center">
        <div className="relative flex aspect-square w-[78vw] max-w-[520px] items-center justify-center sm:w-[60vw]">
          {/* STATİK gölge: tabakla birlikte DÖNMEZ, ayrı katman */}
          <motion.div
            aria-hidden
            animate={{ backgroundColor: active.shadowHex }}
            transition={{ duration: 0.8, ease: EASE_IN_OUT }}
            className="absolute bottom-[6%] left-1/2 h-[14%] w-[62%] -translate-x-1/2 rounded-[50%] blur-2xl"
            style={{ backgroundColor: active.shadowHex }}
          />

          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={active.id}
              custom={direction}
              variants={plateVariants}
              initial="enter"
              animate="center"
              exit="exit"
              onAnimationComplete={(definition) => {
                // Sadece GİRİŞ animasyonu bitince kilidi aç
                if (definition === "center") setIsAnimating(false);
              }}
              className="relative h-full w-full overflow-hidden rounded-full border-4 border-white/15 shadow-[0_25px_60px_rgba(0,0,0,0.55)] ring-1 ring-white/10"
              style={{ willChange: "transform, opacity" }}
            >
              {/* Görseli hafif zoomlayıp gömülü kareli deseni daire dışına taşıyoruz */}
              <img
                src={active.imagePath}
                alt={`${active.name} künefe`}
                width={520}
                height={520}
                draggable={false}
                className="h-full w-full scale-[1.32] object-cover"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Layer 4 — yüzen parçacıklar */}
      <Particles tint={active.bgTextColor.includes("lime") ? "#bef264" : active.bgTextColor.includes("amber") ? "#fcd34d" : "#6ee7b7"} />

      {/* Layer 4 — sol/sağ ok navigasyonu */}
      <button
        type="button"
        aria-label="Önceki"
        disabled={isAnimating}
        onClick={() => paginate("prev")}
        className="group absolute left-3 top-1/2 z-40 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-white/5 text-white backdrop-blur-md transition hover:bg-white/15 disabled:opacity-40 sm:left-8 sm:h-14 sm:w-14"
      >
        <Arrow className="rotate-180" />
      </button>
      <button
        type="button"
        aria-label="Sonraki"
        disabled={isAnimating}
        onClick={() => paginate("next")}
        className="group absolute right-3 top-1/2 z-40 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-white/5 text-white backdrop-blur-md transition hover:bg-white/15 disabled:opacity-40 sm:right-8 sm:h-14 sm:w-14"
      >
        <Arrow />
      </button>

      {/* Layer 4 — ürün detayları */}
      <div className="absolute inset-x-0 bottom-0 z-30 px-5 pb-5 sm:px-12 sm:pb-8">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={active.id}
            custom={direction}
            variants={detailVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="mx-auto flex max-w-3xl flex-col items-center text-center"
          >
            <span className="mb-2 text-xs font-medium uppercase tracking-[0.3em] text-amber-300/80">
              {active.tagline}
            </span>
            <h1 className="font-display text-4xl font-bold text-white sm:text-6xl">
              {active.name}
            </h1>
            <p className="mt-5 max-w-xl text-base font-light leading-loose tracking-wide text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] sm:text-lg">
              {active.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Layer 4 — ilerleme noktaları */}
      <div className="absolute left-1/2 top-20 z-40 flex -translate-x-1/2 gap-2 sm:top-24">
        {KUNEFE_DATA.map((item, i) => (
          <span
            key={item.id}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === activeIndex ? "w-6 bg-white" : "w-1.5 bg-white/40"
            }`}
          />
        ))}
      </div>
    </motion.main>
  );
}

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`h-5 w-5 transition-transform group-hover:translate-x-0.5 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
