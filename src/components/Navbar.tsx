"use client";

import { motion } from "framer-motion";

const LINKS = ["Menü", "Hikâyemiz", "Şubeler", "Rezervasyon"] as const;

export default function Navbar() {
  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" as const }}
      className="absolute inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 sm:px-10 sm:py-6"
    >
      <span className="font-display text-lg font-bold tracking-[0.3em] text-white sm:text-2xl">
        GRANDERA<span className="text-amber-300">.</span>
      </span>

      <nav className="hidden items-center gap-8 md:flex">
        {LINKS.map((link) => (
          <a
            key={link}
            href="#"
            className="text-sm font-medium tracking-wide text-white/70 transition-colors hover:text-white"
          >
            {link}
          </a>
        ))}
      </nav>
    </motion.header>
  );
}
