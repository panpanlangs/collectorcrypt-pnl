"use client"

import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { formatAxisUsd, formatUsd } from "@/lib/money"
import type { SeriesPoint } from "@/lib/series"

const POSITIVE = "#3DDC97"
const NEGATIVE = "#FF6B6B"
const FLAT = "#A1A1AA"
const CURVE = "#F3C76B"
const CURVE_SOFT = "#7EE0FF"

type ChartRow = {
  key: string
  label: string
  tooltip: string
  pnl: number
  high: number
  low: number
  cumulative: number
  pnlMicros: number
  highMicros: number
  lowMicros: number
  cumulativeMicros: number
  incomplete: boolean
}

type CandleProps = {
  x?: number | null
  y?: number | null
  width?: number
  height?: number
  stackedBarStart?: number
  payload?: ChartRow
}

function PnlCandle({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  stackedBarStart,
  payload,
}: CandleProps) {
  if (
    !payload ||
    x == null ||
    y == null ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    width <= 0
  ) {
    return null
  }

  const pnl = payload.pnl
  const high = Number.isFinite(payload.high) ? payload.high : Math.max(0, pnl)
  const low = Number.isFinite(payload.low) ? payload.low : Math.min(0, pnl)
  const zeroY =
    stackedBarStart != null && Number.isFinite(stackedBarStart)
      ? stackedBarStart
      : pnl >= 0
        ? y + Math.max(height, 0)
        : y
  const closePos = pnl === 0 ? zeroY : y
  const bodySpan = Math.abs(zeroY - closePos)
  const span = Math.abs(pnl)
  const pixelsPerUnit = span > 0 && bodySpan > 0 ? bodySpan / span : 0
  const valueY = (value: number) => (pixelsPerUnit > 0 ? zeroY - value * pixelsPerUnit : zeroY)

  const openY = valueY(0)
  const closeY = valueY(pnl)
  const highY = valueY(high)
  const lowY = valueY(low)
  const bodyTop = Math.min(openY, closeY)
  const bodyHeight = Math.max(Math.abs(closeY - openY), 2)
  const bodyWidth = Math.max(3, Math.min(15, width * 0.48))
  const bodyX = x + (width - bodyWidth) / 2
  const wickX = x + width / 2
  const glowWidth = Math.min(width * 0.7, bodyWidth + 8)
  const glowX = x + (width - glowWidth) / 2
  const fill = pnl > 0 ? POSITIVE : pnl < 0 ? NEGATIVE : FLAT
  const glow = pnl > 0 ? "url(#candle-glow-pos)" : pnl < 0 ? "url(#candle-glow-neg)" : undefined

  return (
    <g>
      <line
        x1={wickX}
        x2={wickX}
        y1={highY}
        y2={lowY}
        stroke={fill}
        strokeWidth={1.35}
        strokeLinecap="round"
        opacity={0.95}
      />
      <rect
        x={glowX}
        y={bodyTop - 1}
        width={glowWidth}
        height={bodyHeight + 2}
        rx={4}
        fill={fill}
        opacity={0.22}
        filter={glow}
      />
      <rect
        x={bodyX}
        y={bodyTop}
        width={bodyWidth}
        height={bodyHeight}
        rx={2.5}
        fill={fill}
        stroke="rgba(255,255,255,0.18)"
        strokeWidth={0.6}
      />
    </g>
  )
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ payload?: ChartRow }>
}) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  const periodClass =
    row.pnlMicros > 0 ? "text-emerald-300" : row.pnlMicros < 0 ? "text-rose-300" : "text-zinc-300"
  const cumClass =
    row.cumulativeMicros > 0
      ? "text-emerald-200"
      : row.cumulativeMicros < 0
        ? "text-rose-200"
        : "text-zinc-200"
  return (
    <div className="min-w-[176px] rounded-xl border border-white/12 bg-[#14081f]/95 px-3 py-2.5 text-xs shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-md">
      <p className="font-medium text-zinc-100">{row.tooltip}</p>
      <div className="mt-1.5 space-y-0.5">
        <p className={periodClass}>Period {formatUsd(row.pnlMicros, true)}</p>
        <p className={cumClass}>
          <span className="text-[#F3C76B]">Cumulative</span> {formatUsd(row.cumulativeMicros, true)}
        </p>
      </div>
      {row.incomplete ? (
        <p className="mt-1 text-zinc-400">Some amounts in this period are unavailable.</p>
      ) : null}
    </div>
  )
}

function domain(values: number[]): [number, number] {
  const dataMin = Math.min(...values)
  const dataMax = Math.max(...values)
  const min = Math.min(0, dataMin)
  const max = Math.max(0, dataMax)
  const span = Math.max(max - min, 1)
  const pad = span * 0.1
  return [min - (min < 0 ? pad : 0), max + (max > 0 ? pad : span * 0.04)]
}

export function PnlChart({ points }: { points: SeriesPoint[] }) {
  const rows: ChartRow[] = points.map((point) => ({
    key: point.key,
    label: point.label,
    tooltip: point.tooltip,
    pnl: point.pnlMicros / 1_000_000,
    high: point.highMicros / 1_000_000,
    low: point.lowMicros / 1_000_000,
    cumulative: point.cumulativeMicros / 1_000_000,
    pnlMicros: point.pnlMicros,
    highMicros: point.highMicros,
    lowMicros: point.lowMicros,
    cumulativeMicros: point.cumulativeMicros,
    incomplete: point.incomplete,
  }))
  const crowded = rows.length > 28
  const tickGap = rows.length > 24 ? 44 : 26
  const periodDomain = domain(rows.flatMap((row) => [row.pnl, row.high, row.low]))
  const cumulativeDomain = domain(rows.map((row) => row.cumulative))

  return (
    <div className="w-full min-w-0">
      <div className="h-64 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={rows}
            margin={{ top: 10, right: 6, left: 0, bottom: 0 }}
            barCategoryGap={crowded ? "22%" : "32%"}
          >
            <defs>
              <linearGradient id="pnl-curve-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CURVE} stopOpacity={0.28} />
                <stop offset="70%" stopColor={CURVE_SOFT} stopOpacity={0.06} />
                <stop offset="100%" stopColor={CURVE} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="pnl-curve-stroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={CURVE_SOFT} />
                <stop offset="45%" stopColor={CURVE} />
                <stop offset="100%" stopColor="#F0A0E8" />
              </linearGradient>
              <filter id="candle-glow-pos" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="candle-glow-neg" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="curve-glow" x="-20%" y="-40%" width="140%" height="180%">
                <feGaussianBlur stdDeviation="2.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <CartesianGrid
              stroke="rgba(255,255,255,0.07)"
              strokeDasharray="3 6"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              minTickGap={tickGap}
              interval="preserveStartEnd"
              dy={6}
            />
            <YAxis
              yAxisId="period"
              tickFormatter={(value: number) => formatAxisUsd(Math.round(value * 1_000_000))}
              tick={{ fill: "#9ca3af", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              width={46}
              domain={periodDomain}
            />
            <YAxis
              yAxisId="cum"
              orientation="right"
              tickFormatter={(value: number) => formatAxisUsd(Math.round(value * 1_000_000))}
              tick={{ fill: "#E4C27A", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              width={46}
              domain={cumulativeDomain}
            />
            <ReferenceLine
              yAxisId="period"
              y={0}
              stroke="rgba(255,255,255,0.35)"
              strokeWidth={1}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: "rgba(243,199,107,0.45)", strokeWidth: 1, strokeDasharray: "4 4" }}
              wrapperStyle={{ outline: "none" }}
            />
            <Bar
              yAxisId="period"
              dataKey="pnl"
              shape={(props) => <PnlCandle {...props} />}
              maxBarSize={crowded ? 11 : 16}
              isAnimationActive={false}
              name="Period PnL"
            />
            <Area
              yAxisId="cum"
              type="monotone"
              dataKey="cumulative"
              stroke="url(#pnl-curve-stroke)"
              strokeWidth={2.6}
              fill="url(#pnl-curve-fill)"
              dot={rows.length < 3}
              activeDot={{ r: 5, fill: CURVE, stroke: "#14081f", strokeWidth: 2 }}
              isAnimationActive={false}
              baseValue={0}
              name="Cumulative"
              style={{ filter: "url(#curve-glow)" }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
