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

type ShareCardImageProps = {
  payload?: SharePayload | null
  error?: string | null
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
        backgroundColor: SHARE_COLORS.panel,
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
          fontWeight: 770,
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
                backgroundColor: "rgba(255,255,255,0.08)",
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
                  marginTop: 16,
                  color: SHARE_COLORS.ink,
                  fontSize: 24,
                }}
              >
                {`Best pull · ${payload.bestPull.title} · ${formatUsd(payload.bestPull.returnedMicros)}`}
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
