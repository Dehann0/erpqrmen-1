"use client";

import { motion } from "framer-motion";

type Particle = {
  left: string;
  top: string;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  /** sm: küçük ekranlarda gizlenen fazladan parçacıklar */
  desktopOnly?: boolean;
};

// Deterministik konumlar (Math.random YOK) -> SSR/hydration uyumlu.
const PARTICLES: Particle[] = [
  { left: "18%", top: "28%", size: 8, duration: 7, delay: 0, drift: 14 },
  { left: "78%", top: "32%", size: 6, duration: 9, delay: 1.2, drift: -12 },
  { left: "30%", top: "70%", size: 10, duration: 8, delay: 0.6, drift: 18 },
  { left: "68%", top: "66%", size: 7, duration: 10, delay: 1.8, drift: -16 },
  { left: "50%", top: "20%", size: 5, duration: 6.5, delay: 0.9, drift: 10 },
  { left: "12%", top: "55%", size: 6, duration: 9.5, delay: 2.1, drift: -10, desktopOnly: true },
  { left: "86%", top: "52%", size: 9, duration: 8.5, delay: 0.3, drift: 15, desktopOnly: true },
  { left: "42%", top: "82%", size: 5, duration: 7.5, delay: 1.5, drift: -8, desktopOnly: true },
  { left: "60%", top: "12%", size: 7, duration: 11, delay: 2.6, drift: 12, desktopOnly: true },
];

export default function Particles({ tint }: { tint: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {PARTICLES.map((p, i) => (
        <motion.span
          key={i}
          className={`absolute rounded-full blur-[1px] ${p.desktopOnly ? "hidden sm:block" : ""}`}
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            backgroundColor: tint,
            boxShadow: `0 0 ${p.size * 2}px ${tint}`,
            willChange: "transform, opacity",
          }}
          animate={{
            y: [0, -p.drift, 0],
            x: [0, p.drift * 0.5, 0],
            opacity: [0.15, 0.7, 0.15],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut" as const,
          }}
        />
      ))}
    </div>
  );
}
