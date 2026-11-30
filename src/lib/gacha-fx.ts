export type GachaTier = "common" | "uncommon" | "rare" | "epic" | "legendary"

export type GachaFx = {
  confetti: number
  shake: number
  beams: number
  flash: boolean
  slowReveal: boolean
  suspenseMs: number
  glow: string
}

export const GACHA_FX: Record<GachaTier, GachaFx> = {
  common: {
    confetti: 18,
    shake: 1,
    beams: 0,
    flash: false,
    slowReveal: false,
    suspenseMs: 700,
    glow: "oklch(0.86 0.16 85)",
  },
  uncommon: {
    confetti: 32,
    shake: 2,
    beams: 3,
    flash: false,
    slowReveal: false,
    suspenseMs: 900,
    glow: "oklch(0.86 0.18 145)",
  },
  rare: {
    confetti: 52,
    shake: 3,
    beams: 6,
    flash: false,
    slowReveal: false,
    suspenseMs: 1100,
    glow: "oklch(0.82 0.18 210)",
  },
  epic: {
    confetti: 86,
    shake: 4,
    beams: 9,
    flash: true,
    slowReveal: true,
    suspenseMs: 1400,
    glow: "oklch(0.78 0.24 330)",
  },
  legendary: {
    confetti: 110,
    shake: 5,
    beams: 12,
    flash: true,
    slowReveal: true,
    suspenseMs: 1800,
    glow: "oklch(0.9 0.2 85)",
  },
}

export function normalizeGachaTier(tier: string): GachaTier {
  const key = tier.trim().toLowerCase()
  if (key === "legendary" || key === "mythic" || key === "god" || key === "grail") {
    return "legendary"
  }
  if (key === "epic") return "epic"
  if (key === "rare" || key === "ultra" || key === "ultra rare" || key === "secret") return "rare"
  if (key === "uncommon") return "uncommon"
  return "common"
}

export function gachaFxFor(tier: string): GachaFx {
  return GACHA_FX[normalizeGachaTier(tier)]
}

export const RIP_MIN_MS = 1300
