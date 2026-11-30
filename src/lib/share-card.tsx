import { formatUsd } from "./money"
import {
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
  SHARE_COLORS,
  SHARE_CURVE_BOX,
  SHARE_SITE_HOST,
  buildShareCurveGeometry,
  shareCardFlags,
  shareCardPnlColor,
  shareCurveColor,
  type SharePayload,
} from "./share"

type ShareCardImageProps = {
  payload?: SharePayload | null
  error?: string | null
}

function CurveBackdrop({ values, netMicros }: { values: number[]; netMicros: number }) {
  const geometry = buildShareCurveGeometry(values, {
    x: 0,
    y: SHARE_CURVE_BOX.y - 14,
    width: SHARE_CURVE_BOX.width,
    height: SHARE_CURVE_BOX.height,
  })
  if (!geometry) return null
  const color = shareCurveColor(netMicros)
  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        top: 0,
        left: 0,
        width: 1172,
        height: 602,
      }}
    >
      <svg width="1172" height="602" viewBox="0 0 1172 602">
        <defs>
          <linearGradient id="pnl-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.36" />
            <stop offset="75%" stopColor={color} stopOpacity="0.08" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={geometry.areaPath} fill="url(#pnl-area)" />
        <path
          d={geometry.linePath}
          fill="none"
          stroke={color}
          strokeWidth="18"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.2"
        />
        <path
          d={geometry.linePath}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.4"
        />
        <path
          d={geometry.linePath}
          fill="none"
          stroke={color}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}

function StatBox({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div
      style={{
        display: "flex",
        flex: 1,
        flexDirection: "column",
        backgroundColor: "rgba(20, 10, 32, 0.78)",
        border: `1px solid ${SHARE_COLORS.panelLine}`,
        borderRadius: 22,
        padding: "18px 22px 16px",
      }}
    >
      <div
        style={{
          display: "flex",
          color: SHARE_COLORS.gold,
          fontSize: 16,
          letterSpacing: 2.4,
          fontWeight: 700,
        }}
      >
        {label}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 8,
          color: SHARE_COLORS.ink,
          fontSize: 34,
          fontWeight: 700,
          lineHeight: 1.1,
        }}
      >
        {value}
      </div>
      {hint ? (
        <div
          style={{
            display: "flex",
            marginTop: 6,
            color: SHARE_COLORS.muted,
            fontSize: 16,
          }}
        >
          {hint}
        </div>
      ) : null}
    </div>
  )
}

export function ShareCardImage({ payload, error }: ShareCardImageProps) {
  const flags = payload ? shareCardFlags(payload) : null
  return (
    <div
      style={{
        width: SHARE_CARD_WIDTH,
        height: SHARE_CARD_HEIGHT,
        display: "flex",
        backgroundImage: "linear-gradient(120deg, #FFD36A 0%, #F0A0E8 45%, #7EE0FF 100%)",
        padding: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          position: "relative",
          overflow: "hidden",
          borderRadius: 28,
          backgroundColor: SHARE_COLORS.bg,
          backgroundImage:
            "radial-gradient(circle at 8% -10%, rgba(240, 160, 232, 0.42), transparent 42%), radial-gradient(circle at 96% 0%, rgba(126, 224, 255, 0.32), transparent 40%), radial-gradient(circle at 50% 120%, rgba(255, 211, 106, 0.22), transparent 48%)",
          padding: "48px 56px 36px",
          color: SHARE_COLORS.ink,
        }}
      >
        {payload ? <CurveBackdrop values={payload.curve} netMicros={payload.netMicros} /> : null}
        <div
          style={{
            display: "flex",
            position: "absolute",
            top: 0,
            left: 0,
            width: 1172,
            height: 280,
            backgroundImage:
              "linear-gradient(to bottom, rgba(26, 15, 40, 0.72) 0%, rgba(26, 15, 40, 0.15) 70%, rgba(26, 15, 40, 0) 100%)",
          }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                color: SHARE_COLORS.gold,
                fontSize: 20,
                letterSpacing: 5,
                fontWeight: 700,
              }}
            >
              COLLECTOR CRYPT
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 4,
                fontSize: 54,
                fontFamily: "Georgia, 'Times New Roman', serif",
                lineHeight: 1.05,
              }}
            >
              PnL checker
            </div>
          </div>
          {payload ? (
            <div
              style={{
                display: "flex",
                backgroundColor: "rgba(20, 10, 32, 0.72)",
                border: "1px solid rgba(255, 211, 106, 0.38)",
                borderRadius: 999,
                padding: "10px 20px",
                fontSize: 24,
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                color: SHARE_COLORS.ink,
              }}
            >
              {payload.shortWallet}
            </div>
          ) : null}
        </div>

        {error || !payload ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 64,
              flex: 1,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 52,
                fontFamily: "Georgia, 'Times New Roman', serif",
                lineHeight: 1.15,
                maxWidth: 900,
              }}
            >
              {error ?? "Check a Collector Crypt wallet"}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: "auto",
                color: SHARE_COLORS.muted,
                fontSize: 22,
              }}
            >
              {SHARE_SITE_HOST}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div
              style={{
                display: "flex",
                marginTop: 28,
                fontSize: 108,
                fontWeight: 800,
                letterSpacing: -3,
                lineHeight: 1,
                color: shareCardPnlColor(payload.netMicros),
                textShadow: "0 2px 18px rgba(26, 15, 40, 0.85)",
              }}
            >
              {formatUsd(payload.netMicros, true)}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 8,
                color: SHARE_COLORS.muted,
                fontSize: 24,
              }}
            >
              Net cash PnL
            </div>
            {payload.bestPull ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  marginTop: 16,
                  gap: 14,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    color: SHARE_COLORS.ink,
                    fontSize: 24,
                  }}
                >
                  {`Best pull · ${payload.bestPull.title}`}
                </div>
                <div
                  style={{
                    display: "flex",
                    backgroundColor: "rgba(61, 220, 151, 0.18)",
                    border: "1px solid rgba(61, 220, 151, 0.75)",
                    boxShadow: "0 0 20px rgba(61, 220, 151, 0.45)",
                    borderRadius: 999,
                    padding: "6px 16px",
                    color: SHARE_COLORS.green,
                    fontSize: 26,
                    fontWeight: 800,
                  }}
                >
                  {formatUsd(payload.bestPull.returnedMicros)}
                </div>
              </div>
            ) : null}
            <div style={{ display: "flex", gap: 18, marginTop: 28 }}>
              <StatBox
                label="SPENT"
                value={formatUsd(payload.spentMicros)}
                hint={payload.spentPartial ? "Partial total" : "Packs and card buys"}
              />
              <StatBox
                label="RETURNED"
                value={formatUsd(payload.returnedMicros)}
                hint="Buybacks and sales"
              />
              <StatBox
                label="PULLS"
                value={payload.packs.toLocaleString("en-US")}
                hint={payload.packs === 1 ? "Counted pack" : "Counted packs"}
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                marginTop: "auto",
                color: SHARE_COLORS.muted,
                fontSize: 20,
              }}
            >
              <div style={{ display: "flex" }}>{SHARE_SITE_HOST}</div>
              <div style={{ display: "flex" }}>{flags ?? "Unofficial checker"}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
