import { formatUsd, shortWallet } from "./money"
import type { Summary } from "./series"
import type { LedgerTransaction, WalletReport } from "./types"

export const SHARE_SITE_HOST = "collectorcrypt-pnl-curve.vercel.app"
export const SHARE_SITE_ORIGIN = `https://${SHARE_SITE_HOST}`
export const SHARE_CARD_WIDTH = 1200
export const SHARE_CARD_HEIGHT = 630

export const SHARE_COLORS = {
  bg: "#1A0F28",
  ink: "#F7F0FF",
  muted: "#C9B8DE",
  gold: "#FFD36A",
  green: "#3DDC97",
  red: "#FF6B6B",
  cyan: "#7EE0FF",
  pink: "#F0A0E8",
  panel: "rgba(255, 255, 255, 0.07)",
  panelLine: "rgba(255, 211, 106, 0.28)",
} as const

export type ShareBestPull = {
  title: string
  returnedMicros: number
  rarity: string | null
}

export type SharePayload = {
  wallet: string
  shortWallet: string
  netMicros: number
  spentMicros: number
  returnedMicros: number
  packs: number
  kept: number
  spentPartial: boolean
  returnedPartial: boolean
  truncated: boolean
  bestPull: ShareBestPull | null
  shareUrl: string
}

export function sharePath(wallet: string): string {
  return `/share/${wallet}`
}

export function shareUrl(wallet: string): string {
  return `${SHARE_SITE_ORIGIN}${sharePath(wallet)}`
}

export function intentPostUrl(text: string): string {
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}`
}

export function findBestPull(transactions: LedgerTransaction[]): ShareBestPull | null {
  let best: LedgerTransaction | null = null
  for (const transaction of transactions) {
    if (!transaction.counted || transaction.kind !== "pack") continue
    if (transaction.returnedMicros == null || transaction.returnedMicros <= 0) continue
    if (
      !best ||
      (best.returnedMicros ?? 0) < transaction.returnedMicros ||
      ((best.returnedMicros ?? 0) === transaction.returnedMicros && transaction.title.localeCompare(best.title) < 0)
    ) {
      best = transaction
    }
  }
  if (!best || best.returnedMicros == null) return null
  return {
    title: best.title,
    returnedMicros: best.returnedMicros,
    rarity: best.rarity,
  }
}

export function buildSharePayload(report: WalletReport, summary: Summary): SharePayload {
  return {
    wallet: report.wallet,
    shortWallet: shortWallet(report.wallet),
    netMicros: summary.netMicros,
    spentMicros: summary.spentMicros,
    returnedMicros: summary.returnedMicros,
    packs: summary.packs,
    kept: summary.kept,
    spentPartial: summary.spentPartial,
    returnedPartial: summary.returnedPartial,
    truncated: report.truncated,
    bestPull: findBestPull(report.transactions),
    shareUrl: shareUrl(report.wallet),
  }
}

export function pnlEmoji(netMicros: number): string {
  if (netMicros > 0) return "📈"
  if (netMicros < 0) return "📉"
  return "⚖️"
}

export function buildTweetText(payload: SharePayload): string {
  const pnl = formatUsd(payload.netMicros, true)
  const hook = `${pnlEmoji(payload.netMicros)} ${pnl} PnL on @Collector_Crypt`
  const pulls = `${payload.packs.toLocaleString("en-US")} pull${payload.packs === 1 ? "" : "s"}`
  const mid = `${pulls} · spent ${formatUsd(payload.spentMicros)} vs ${formatUsd(payload.returnedMicros)} back`
  const lines = [hook, "", mid]
  if (payload.bestPull) {
    lines.push(`Best pull: ${payload.bestPull.title} (${formatUsd(payload.bestPull.returnedMicros)})`)
  }
  lines.push("", payload.shareUrl)
  return lines.join("\n")
}

export function shareCardPnlColor(netMicros: number): string {
  if (netMicros > 0) return SHARE_COLORS.green
  if (netMicros < 0) return SHARE_COLORS.red
  return SHARE_COLORS.ink
}

export function shareCardFlags(payload: SharePayload): string | null {
  const notes: string[] = []
  if (payload.truncated) notes.push("Partial pack history")
  if (payload.spentPartial || payload.returnedPartial) notes.push("Some amounts unavailable")
  if (payload.kept) {
    notes.push(`${payload.kept.toLocaleString("en-US")} kept at $0`)
  }
  return notes.length ? notes.join(" · ") : null
}
