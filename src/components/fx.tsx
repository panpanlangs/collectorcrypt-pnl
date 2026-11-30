"use client"

import { useEffect, useMemo, useState, type CSSProperties } from "react"
import { formatUsd } from "@/lib/money"

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(media.matches)
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])
  return reduced
}

export function AnimatedUsd({
  micros,
  signed = false,
  className,
}: {
  micros: number | null
  signed?: boolean
  className?: string
}) {
  const reduced = usePrefersReducedMotion()
  const [shown, setShown] = useState<number | null>(reduced ? micros : micros == null ? null : 0)

  useEffect(() => {
    if (micros == null || !Number.isFinite(micros)) {
      setShown(null)
      return
    }
    if (reduced) {
      setShown(micros)
      return
    }
    const from = 0
    const start = performance.now()
    const duration = 900
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3
      setShown(Math.round(from + (micros - from) * eased))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [micros, reduced])

  return <span className={className}>{formatUsd(shown, signed)}</span>
}

const CONFETTI_COLORS = [
  "oklch(0.86 0.18 85)",
  "oklch(0.78 0.22 340)",
  "oklch(0.82 0.16 200)",
  "oklch(0.86 0.2 145)",
  "oklch(0.75 0.2 25)",
  "oklch(0.8 0.2 300)",
]

export function ConfettiBurst({ fire, count = 36 }: { fire: boolean; count?: number }) {
  const reduced = usePrefersReducedMotion()
  const [visible, setVisible] = useState(false)
  const pieces = useMemo(
    () =>
      Array.from({ length: Math.max(0, count) }, (_, index) => ({
        id: index,
        left: `${4 + ((index * 17) % 92)}%`,
        delay: `${(index % 10) * 0.04}s`,
        color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
        dx: `${(index % 2 === 0 ? 1 : -1) * (12 + (index % 7) * 8)}px`,
        rotate: index * 24,
      })),
    [count],
  )

  useEffect(() => {
    if (!fire || reduced) return
    setVisible(true)
    const timeout = window.setTimeout(() => setVisible(false), 1800)
    return () => window.clearTimeout(timeout)
  }, [fire, reduced])

  if (!visible) return null

  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className="confetti-piece"
          style={{
            left: piece.left,
            background: piece.color,
            animationDelay: piece.delay,
            ["--dx"]: piece.dx,
            transform: `rotate(${piece.rotate}deg)`,
          } as CSSProperties}
        />
      ))}
    </div>
  )
}

export function Sparkles({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {[
        "left-[8%] top-[12%]",
        "right-[12%] top-[18%]",
        "left-[18%] bottom-[16%]",
        "right-[20%] bottom-[10%]",
        "left-[48%] top-[6%]",
      ].map((pos, index) => (
        <span
          key={pos}
          className={`sparkle absolute h-3 w-3 rounded-full bg-white shadow-[0_0_12px_white] ${pos}`}
          style={{ animationDelay: `${index * 0.18}s` }}
        />
      ))}
    </div>
  )
}

export function PackRipLoader({
  label,
  shake = 2,
  hintColor,
}: {
  label: string
  shake?: number
  hintColor?: string
}) {
  const intensity = Math.max(1, Math.min(5, shake))
  return (
    <div className="flex flex-col items-center gap-4 py-6" aria-busy="true" aria-live="polite">
      <div className={`relative h-40 w-32 [perspective:900px] pack-shake-${intensity}`}>
        <div
          className="pack-rip holo-shimmer h-full w-full rounded-xl border border-white/20 bg-gradient-to-br from-fuchsia-400 via-amber-300 to-cyan-300"
          style={
            {
              boxShadow: hintColor
                ? `0 0 28px ${hintColor}, 0 0 64px ${hintColor}`
                : "0 0 32px oklch(0.75 0.25 330 / 0.5)",
              ["--hint"]: hintColor ?? "transparent",
            } as CSSProperties
          }
        />
        <Sparkles />
      </div>
      <p className="text-sm font-medium text-[#FFD36A]">{label}</p>
    </div>
  )
}

export function RevealBeams({ count, color }: { count: number; color: string }) {
  if (count <= 0) return null
  return (
    <div className="reveal-beams" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className="reveal-beam"
          style={{
            background: `linear-gradient(to top, transparent, ${color})`,
            ["--rot"]: `${(360 / count) * index}deg`,
            animationDelay: `${index * 0.05}s`,
          } as CSSProperties}
        />
      ))}
    </div>
  )
}

export function ScreenFlash({ fire }: { fire: boolean }) {
  const reduced = usePrefersReducedMotion()
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!fire || reduced) return
    setVisible(true)
    const timeout = window.setTimeout(() => setVisible(false), 450)
    return () => window.clearTimeout(timeout)
  }, [fire, reduced])
  if (!visible) return null
  return <div className="screen-flash" aria-hidden="true" />
}

export function rarityBadgeClass(tier: string): string {
  const key = tier.toLowerCase()
  if (key === "epic" || key === "legendary" || key === "mythic") return "badge-glow badge-epic"
  if (key === "rare" || key === "ultra" || key === "ultra rare" || key === "secret") return "badge-glow badge-rare"
  if (key === "uncommon") return "badge-glow badge-uncommon"
  if (key === "common") return "badge-glow badge-common"
  if (key === "sale") return "badge-glow badge-sale"
  if (key === "buy") return "badge-glow badge-buy"
  if (key === "pack") return "badge-glow badge-pack"
  return "badge-glow badge-rarity"
}

export function rarityLabel(tier: string): string {
  return tier
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ")
}
