"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { RotateCw } from "lucide-react";

/**
 * Tactile interactive CSS 3D folding greeting card on the landing page.
 * Demonstrates Greetty's signature foldable + animated experience right away.
 */
export function HeroCardDemo() {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="relative flex flex-col items-center gap-5 select-none">
      {/* Ambient floating badges */}
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-4 -left-2 z-20 hidden rounded-full border border-border bg-card/95 px-3 py-1.5 text-xs font-medium text-foreground paper-shadow sm:inline-flex sm:items-center"
      >
        Bi-fold · 127 × 178 mm
      </motion.div>

      <motion.div
        animate={{ y: [0, 7, 0] }}
        transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
        className="pointer-events-none absolute -right-2 -bottom-2 z-20 hidden rounded-full border border-border bg-card/95 px-3 py-1.5 text-xs font-medium text-foreground paper-shadow sm:inline-flex sm:items-center"
      >
        Ready to fold &amp; share
      </motion.div>

      {/* 3D Perspective Stage */}
      <div
        className="relative flex h-[340px] w-full max-w-[440px] items-center justify-center sm:h-[380px]"
        style={{ perspective: 1300 }}
      >
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-label={isOpen ? "Close sample greeting card" : "Open sample greeting card"}
          className="group relative h-[280px] w-[200px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 sm:h-[316px] sm:w-[224px]"
          style={{
            transformStyle: "preserve-3d",
            transform: isOpen ? "translateX(26%) rotateX(8deg) rotateY(-10deg)" : "translateX(0%) rotateX(8deg) rotateY(-18deg)",
            transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Inside Right Base Panel */}
          <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-r-2xl rounded-l-[3px] border border-[#E5DCCF] bg-[#FFFDF9] p-6 text-center shadow-[0_24px_50px_-20px_rgba(28,25,23,0.28)]">
            <div className="pointer-events-none absolute inset-3 rounded-xl border border-dashed border-[#E8DCD0]" />
            <motion.div
              animate={isOpen ? { opacity: 1, y: 0 } : { opacity: 0.25, y: 6 }}
              transition={{ duration: 0.45, delay: isOpen ? 0.22 : 0 }}
              className="relative z-10 flex flex-col items-center gap-3"
            >
              <span className="h-1 w-8 rounded-full bg-primary/65" />
              <p className="font-[family-name:var(--font-fraunces)] text-2xl leading-tight font-medium text-[#2A1F1D]">
                Here&apos;s to your brightest year yet
              </p>
              <p className="text-xs leading-relaxed text-[#7A6F68]">
                Wishing you warm mornings, happy surprises, and cake worth celebrating.
              </p>
              <span className="mt-1 inline-block h-px w-10 bg-primary/40" />
              <span className="text-[11px] font-medium tracking-wider text-primary uppercase">
                With love, Maya
              </span>
            </motion.div>
          </div>

          {/* Hinged Front Cover (flips open to the left) */}
          <div
            className="absolute inset-0 origin-left"
            style={{
              transformStyle: "preserve-3d",
              transform: isOpen ? "rotateY(-152deg)" : "rotateY(0deg)",
              transition: "transform 850ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {/* Outer Front Cover */}
            <div
              className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-r-2xl rounded-l-[3px] border border-[#F0D1D6] bg-gradient-to-br from-[#FFF2EE] via-[#FCE5E8] to-[#F7D5DC] p-6 text-left shadow-[0_18px_40px_-16px_rgba(140,42,60,0.28)]"
              style={{ backfaceVisibility: "hidden" }}
            >
              {/* Soft decorative confetti dots */}
              <div className="pointer-events-none absolute top-5 right-6 size-3 rounded-full bg-[#F59E0B]/70" />
              <div className="pointer-events-none absolute top-14 right-12 size-2 rounded-full bg-primary/60" />
              <div className="pointer-events-none absolute bottom-16 left-5 size-2.5 rotate-45 rounded-[2px] bg-[#7C5CBF]/50" />
              <div className="pointer-events-none absolute top-24 left-8 size-1.5 rounded-full bg-[#2F8A68]/60" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#9F2B43] uppercase">
                  Birthday
                </span>
                <span className="font-mono text-[10px] font-medium text-[#7A3846]">
                  5 × 7&quot;
                </span>
              </div>

              <div className="relative z-10 my-auto">
                <p className="font-[family-name:var(--font-fraunces)] text-[2rem] leading-[1.05] font-semibold tracking-tight text-[#431922] sm:text-[2.25rem]">
                  Happy
                  <br />
                  Birthday!
                </p>
                <div className="mt-3 h-1 w-12 rounded-full bg-primary/70" />
              </div>

              <div className="relative z-10 flex items-center justify-between text-[11px] font-medium text-[#7A3846]">
                <span>Tap to open</span>
                <span>01</span>
              </div>
            </div>

            {/* Inside Left Cover */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-center rounded-l-2xl rounded-r-[3px] border border-[#E5DCCF] bg-[#FAF4EE] p-5 text-center"
              style={{
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              {/* Soft arch illustration */}
              <div className="relative flex h-36 w-28 flex-col items-center justify-center rounded-t-full border border-[#E6D6C7] bg-white/80 px-3">
                <div className="flex gap-1.5">
                  <span className="size-3 rounded-full bg-[#E8506A]/75" />
                  <span className="size-3 rounded-full bg-[#F59E0B]/75" />
                  <span className="size-3 rounded-full bg-[#7C5CBF]/65" />
                </div>
                <p className="mt-3 font-[family-name:var(--font-fraunces)] text-base italic text-[#5C4942]">
                  Make a wish
                </p>
              </div>
              {/* Subtle crease gradient */}
              <div className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-black/[0.06] to-transparent" />
            </div>
          </div>
        </button>
      </div>

      {/* Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground shadow-xs transition-colors hover:border-primary/40 hover:text-foreground cursor-pointer"
      >
        <RotateCw className="size-3.5 text-primary" />
        {isOpen ? "Fold card closed" : "Click to unfold card"}
      </button>
    </div>
  );
}
