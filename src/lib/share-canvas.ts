import { formatUsd } from "./money"
import {
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
  SHARE_COLORS,
  SHARE_SITE_HOST,
  shareCardFlags,
  shareCardPnlColor,
  type SharePayload,
} from "./share"

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = gradient
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

export function drawShareCard(
  canvas: HTMLCanvasElement,
  payload: SharePayload | null,
  error?: string | null,
) {
  canvas.width = SHARE_CARD_WIDTH
  canvas.height = SHARE_CARD_HEIGHT
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Could not draw the share card.")

  const frame = ctx.createLinearGradient(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT)
  frame.addColorStop(0, SHARE_COLORS.gold)
  frame.addColorStop(0.45, SHARE_COLORS.pink)
  frame.addColorStop(1, SHARE_COLORS.cyan)
  ctx.fillStyle = frame
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT)

  const x = 14
  const y = 14
  const w = SHARE_CARD_WIDTH - 28
  const h = SHARE_CARD_HEIGHT - 28
  roundedRect(ctx, x, y, w, h, 28)
  ctx.fillStyle = SHARE_COLORS.bg
  ctx.fill()
  ctx.save()
  ctx.clip()
  glow(ctx, x + 80, y - 10, 280, "rgba(240, 160, 232, 0.42)")
  glow(ctx, x + w - 40, y + 20, 260, "rgba(126, 224, 255, 0.32)")
  glow(ctx, x + w / 2, y + h + 40, 300, "rgba(255, 211, 106, 0.22)")
  ctx.restore()

  const left = 70
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = SHARE_COLORS.gold
  ctx.font = "700 20px Geist, ui-sans-serif, system-ui, sans-serif"
  ctx.letterSpacing = "5px"
  ctx.fillText("COLLECTOR CRYPT", left, 98)
  ctx.letterSpacing = "0px"
  ctx.fillStyle = SHARE_COLORS.ink
  ctx.font = '400 54px "Instrument Serif", Georgia, "Times New Roman", serif'
  ctx.fillText("PnL checker", left, 158)

  if (payload) {
    const pill = payload.shortWallet
    ctx.font = "600 24px ui-monospace, SFMono-Regular, Menlo, monospace"
    const pillWidth = ctx.measureText(pill).width + 40
    const pillX = SHARE_CARD_WIDTH - 70 - pillWidth
    const pillY = 72
    roundedRect(ctx, pillX, pillY, pillWidth, 48, 24)
    ctx.fillStyle = "rgba(255,255,255,0.08)"
    ctx.fill()
    ctx.strokeStyle = "rgba(255, 211, 106, 0.38)"
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = SHARE_COLORS.ink
    ctx.fillText(pill, pillX + 20, pillY + 33)
  }

  if (error || !payload) {
    ctx.fillStyle = SHARE_COLORS.ink
    ctx.font = '400 52px "Instrument Serif", Georgia, "Times New Roman", serif'
    wrapText(ctx, error ?? "Check a Collector Crypt wallet", left, 280, 980, 62)
    ctx.fillStyle = SHARE_COLORS.muted
    ctx.font = "500 22px Geist, ui-sans-serif, system-ui, sans-serif"
    ctx.fillText(SHARE_SITE_HOST, left, 560)
    return
  }

  ctx.fillStyle = shareCardPnlColor(payload.netMicros)
  ctx.font = "800 108px Geist, ui-sans-serif, system-ui, sans-serif"
  ctx.letterSpacing = "-3px"
  ctx.fillText(formatUsd(payload.netMicros, true), left, 300)
  ctx.letterSpacing = "0px"
  ctx.fillStyle = SHARE_COLORS.muted
  ctx.font = "500 24px Geist, ui-sans-serif, system-ui, sans-serif"
  ctx.fillText("Net cash PnL", left, 336)

  let statsTop = 392
  if (payload.bestPull) {
    ctx.fillStyle = SHARE_COLORS.ink
    ctx.font = "500 24px Geist, ui-sans-serif, system-ui, sans-serif"
    const best = `Best pull · ${payload.bestPull.title} · ${formatUsd(payload.bestPull.returnedMicros)}`
    ctx.fillText(truncate(ctx, best, 1060), left, 372)
    statsTop = 404
  }

  const gap = 18
  const boxW = (SHARE_CARD_WIDTH - 140 - gap * 2) / 3
  const boxH = 126
  const boxes = [
    {
      label: "SPENT",
      value: formatUsd(payload.spentMicros),
      hint: payload.spentPartial ? "Partial total" : "Packs and card buys",
    },
    {
      label: "RETURNED",
      value: formatUsd(payload.returnedMicros),
      hint: "Buybacks and sales",
    },
    {
      label: "PULLS",
      value: payload.packs.toLocaleString("en-US"),
      hint: payload.packs === 1 ? "Counted pack" : "Counted packs",
    },
  ]
  boxes.forEach((box, index) => {
    const bx = left + index * (boxW + gap)
    roundedRect(ctx, bx, statsTop, boxW, boxH, 22)
    ctx.fillStyle = SHARE_COLORS.panel
    ctx.fill()
    ctx.strokeStyle = SHARE_COLORS.panelLine
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = SHARE_COLORS.gold
    ctx.font = "700 16px Geist, ui-sans-serif, system-ui, sans-serif"
    ctx.letterSpacing = "2.4px"
    ctx.fillText(box.label, bx + 22, statsTop + 36)
    ctx.letterSpacing = "0px"
    ctx.fillStyle = SHARE_COLORS.ink
    ctx.font = "770 34px Geist, ui-sans-serif, system-ui, sans-serif"
    ctx.fillText(truncate(ctx, box.value, boxW - 44), bx + 22, statsTop + 76)
    ctx.fillStyle = SHARE_COLORS.muted
    ctx.font = "500 16px Geist, ui-sans-serif, system-ui, sans-serif"
    ctx.fillText(box.hint, bx + 22, statsTop + 104)
  })

  const flags = shareCardFlags(payload) ?? "Unofficial checker"
  ctx.fillStyle = SHARE_COLORS.muted
  ctx.font = "500 20px Geist, ui-sans-serif, system-ui, sans-serif"
  ctx.fillText(SHARE_SITE_HOST, left, 586)
  const flagWidth = ctx.measureText(flags).width
  ctx.fillText(flags, SHARE_CARD_WIDTH - 70 - flagWidth, 586)
}

function truncate(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let value = text
  while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
    value = value.slice(0, -1)
  }
  return `${value}…`
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(" ")
  let line = ""
  let cursor = y
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, cursor)
      line = word
      cursor += lineHeight
    } else {
      line = next
    }
  }
  if (line) ctx.fillText(line, x, cursor)
}
