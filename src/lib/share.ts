import { formatUsd, shortWallet } from "./money"
import { buildSeries, type Summary } from "./series"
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
  curve: number[]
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
    curve: shareCurveValues(report.transactions),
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


export const SHARE_CURVE_MAX_POINTS = 80
/** Curve box in full-card coordinates (1200x630), inside the 14px frame. */
export const SHARE_CURVE_BOX = { x: 14, y: 62, width: 1172, height: 530 }

export type SharePoint = { x: number; y: number }
export type ShareCurveGeometry = {
  points: SharePoint[]
  linePath: string
  areaPath: string
}

export function shareCurveColor(netMicros: number): string {
  return netMicros >= 0 ? SHARE_COLORS.green : SHARE_COLORS.red
}

export function downsampleCurve(values: number[], maxPoints: number): number[] {
  if (values.length <= maxPoints) return values
  if (maxPoints < 2) return values.slice(0, 1)
  const last = values.length - 1
  const sampled: number[] = []
  let previous = -1
  for (let i = 0; i < maxPoints; i++) {
    const index = Math.round((i * last) / (maxPoints - 1))
    if (index === previous) continue
    sampled.push(values[index] as number)
    previous = index
  }
  if (sampled[0] !== values[0]) sampled.unshift(values[0] as number)
  if (sampled[sampled.length - 1] !== values[last]) sampled.push(values[last] as number)
  return sampled
}

export function shareCurveValues(transactions: LedgerTransaction[]): number[] {
  const series = buildSeries(transactions, { timeZone: "UTC", bucket: "day", range: "ALL" })
  if (series.points.length === 0) return []
  return downsampleCurve(
    [0, ...series.points.map((point) => point.cumulativeMicros)],
    SHARE_CURVE_MAX_POINTS,
  )
}

export function buildShareCurveGeometry(
  values: number[],
  box: { x: number; y: number; width: number; height: number } = SHARE_CURVE_BOX,
): ShareCurveGeometry | null {
  if (values.length < 2) return null
  const minValue = Math.min(0, ...values)
  const maxValue = Math.max(0, ...values)
  const span = maxValue - minValue || 1
  const pad = box.height * 0.08
  const usable = box.height - pad * 2
  const last = values.length - 1
  const points = values.map((value, index) => ({
    x: box.x + (index / last) * box.width,
    y: box.y + pad + (1 - (value - minValue) / span) * usable,
  }))
  const linePath = smoothLinePath(points)
  const first = points[0]
  const end = points[points.length - 1]
  const areaPath = `${linePath} L${end.x.toFixed(2)} ${(box.y + box.height).toFixed(2)} L${first.x.toFixed(2)} ${(box.y + box.height).toFixed(2)} Z`
  return { points, linePath, areaPath }
}

function smoothLinePath(points: SharePoint[]): string {
  const start = points[0]
  if (points.length === 1) return `M${start.x.toFixed(2)} ${start.y.toFixed(2)}`
  if (points.length === 2) {
    const end = points[1]
    return `M${start.x.toFixed(2)} ${start.y.toFixed(2)} L${end.x.toFixed(2)} ${end.y.toFixed(2)}`
  }
  let d = `M${start.x.toFixed(2)} ${start.y.toFixed(2)}`
  for (let i = 1; i < points.length - 1; i++) {
    const current = points[i]
    const next = points[i + 1]
    const midX = (current.x + next.x) / 2
    const midY = (current.y + next.y) / 2
    d += ` Q${current.x.toFixed(2)} ${current.y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`
  }
  const last = points[points.length - 1]
  d += ` T${last.x.toFixed(2)} ${last.y.toFixed(2)}`
  return d
}
