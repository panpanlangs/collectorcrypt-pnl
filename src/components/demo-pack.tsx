"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Volume2, VolumeX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  AnimatedUsd,
  ConfettiBurst,
  PackRipLoader,
  RevealBeams,
  ScreenFlash,
  Sparkles,
  rarityBadgeClass,
  usePrefersReducedMotion,
} from "@/components/fx"
import {
  isDemoSoundOn,
  playReveal,
  playSuspenseHint,
  setDemoSoundOn,
  startRipLoop,
  stopRipLoop,
  unlockGachaAudio,
} from "@/lib/gacha-audio"
import { RIP_MIN_MS, gachaFxFor } from "@/lib/gacha-fx"
import type { DemoMachine, DemoRip, Tier } from "@/lib/demo-pack-types"

const BLOCKRIPS_REF = "https://blockrips.com/r/panpanlangs"
const TIER_LABEL: Record<Tier, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
}

type Phase = "idle" | "ripping" | "suspense" | "reveal"

function formatUsdSimple(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value)
}

function formatOdds(weight: number): string {
  const pct = weight * 100
  const digits = pct >= 10 || Number.isInteger(pct) ? 0 : 1
  return `${pct.toFixed(digits)}%`
}

function rangeLabel(range: { start: number; end: number | null } | undefined): string {
  if (!range) return ""
  if (range.end == null) return `${formatUsdSimple(range.start)}+`
  return `${formatUsdSimple(range.start)} – ${formatUsdSimple(range.end)}`
}

export function DemoPack() {
  const reducedMotion = usePrefersReducedMotion()
  const [machine, setMachine] = useState<DemoMachine | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [ripError, setRipError] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [result, setResult] = useState<DemoRip | null>(null)
  const [celebrate, setCelebrate] = useState(0)
  const [soundOn, setSoundOn] = useState(true)
  const timers = useRef<number[]>([])

  useEffect(() => {
    setSoundOn(isDemoSoundOn())
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch("/api/demo-pack")
      .then(async (response) => {
        const body = (await response.json()) as { machine?: DemoMachine; error?: string }
        if (!response.ok) throw new Error(body.error || "Could not load the pack.")
        if (!body.machine) throw new Error("Collector Crypt did not return pack details.")
        if (!cancelled) {
          setMachine(body.machine)
          setLoadError(null)
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : "Could not load the pack.")
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id))
      stopRipLoop()
    }
  }, [])

  function later(ms: number, fn: () => void) {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
  }

  function toggleSound() {
    const next = !soundOn
    setSoundOn(next)
    setDemoSoundOn(next)
    if (next) void unlockGachaAudio()
    else stopRipLoop()
  }

  async function rip() {
    if (phase === "ripping" || phase === "suspense") return
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
    setRipError(null)
    setResult(null)
    setPhase("ripping")
    void unlockGachaAudio()
    startRipLoop()
    const started = Date.now()
    try {
      const response = await fetch("/api/demo-pack/rip", { method: "POST" })
      const body = (await response.json()) as DemoRip & { error?: string }
      if (!response.ok) throw new Error(body.error || "Could not rip a demo pack.")
      const wait = Math.max(0, RIP_MIN_MS - (Date.now() - started))
      if (wait) await new Promise((resolve) => window.setTimeout(resolve, wait))
      const fx = gachaFxFor(body.tier)
      const suspenseMs = reducedMotion ? 0 : fx.suspenseMs
      if (suspenseMs > 0) {
        playSuspenseHint()
        setResult(body)
        setPhase("suspense")
        if (body.machine) setMachine(body.machine)
        later(suspenseMs, () => {
          playReveal(body.tier)
          setPhase("reveal")
          setCelebrate((count) => count + 1)
        })
      } else {
        stopRipLoop()
        playReveal(body.tier)
        setResult(body)
        setPhase("reveal")
        setCelebrate((count) => count + 1)
        if (body.machine) setMachine(body.machine)
      }
    } catch (error: unknown) {
      stopRipLoop()
      setPhase("idle")
      setRipError(error instanceof Error ? error.message : "Could not rip a demo pack.")
    }
  }

  const ripping = phase === "ripping"
  const suspense = phase === "suspense"
  const revealed = phase === "reveal" && result
  const pending = result && (suspense || revealed) ? result : null
  const fx = pending ? gachaFxFor(pending.tier) : null
  const shakeClass = fx?.flash && revealed && !reducedMotion ? "screen-shake" : ""

  return (
    <div className={`relative min-h-full overflow-hidden ${shakeClass}`}>
      <ConfettiBurst fire={celebrate > 0 && phase === "reveal"} count={fx?.confetti ?? 36} key={celebrate || "idle"} />
      <ScreenFlash fire={celebrate > 0 && Boolean(fx?.flash) && phase === "reveal"} />
      <button
        type="button"
        onClick={toggleSound}
        className="absolute right-4 top-4 z-30 inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-3 text-xs font-medium text-[#FFD36A] hover:bg-black/50"
        aria-pressed={soundOn}
        aria-label={soundOn ? "Sound on, click to mute" : "Sound off, click to unmute"}
      >
        {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
        {soundOn ? "Sound on" : "Sound off"}
      </button>
      <main className="relative mx-auto flex w-full max-w-xl flex-col items-center gap-6 px-4 py-10 sm:px-6 sm:py-14">
        <header className="flex w-full flex-col items-center gap-3 text-center">
          <p className="text-xs font-medium tracking-[0.18em] text-[#FFD36A] uppercase">
            Free demo · no wallet
          </p>
          <h1 className="font-display text-4xl leading-none text-balance sm:text-5xl">
            {machine?.name ?? "Grail Pokémon Gacha Pack"}
          </h1>
          <p className="max-w-md text-sm leading-6 text-muted-foreground sm:text-base">
            A free look at the official ${machine?.price ?? 1000} Collector Crypt pack, using live
            odds and real cards. Nothing is purchased, and no card is awarded.
          </p>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-xl border border-white/20 bg-white/5 px-4 text-sm text-[#FFD36A] hover:bg-white/10"
          >
            Back to PnL checker
          </Link>
        </header>

        {loadError ? (
          <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {loadError}
          </p>
        ) : null}

        {machine && phase !== "reveal" && phase !== "suspense" ? (
          <ul className="grid w-full grid-cols-2 gap-2 text-left sm:grid-cols-4">
            {(["common", "uncommon", "rare", "epic"] as Tier[]).map((tier) => (
              <li key={tier} className="holo-shimmer rounded-xl border border-border bg-card/80 px-3 py-2">
                <Badge className={`${rarityBadgeClass(tier)} mb-1`}>{TIER_LABEL[tier]}</Badge>
                <p className="text-sm tabular-nums text-[#FFD36A]">{formatOdds(machine.odds[tier])}</p>
                <p className="text-[11px] leading-4 text-muted-foreground">
                  {rangeLabel(machine.tierRanges[tier])}
                </p>
              </li>
            ))}
          </ul>
        ) : null}

        {ripping ? <PackRipLoader label="Ripping a live pack…" shake={2} /> : null}

        {suspense && pending && fx ? (
          <PackRipLoader
            label="Something's in the pack…"
            shake={fx.shake}
            hintColor={fx.glow}
          />
        ) : null}

        {revealed && result && fx ? (
          <section className="reveal-pop relative flex w-full flex-col items-center gap-4 text-center">
            <div className="relative flex w-full justify-center py-4">
              <RevealBeams count={reducedMotion ? 0 : fx.beams} color={fx.glow} />
              <Sparkles />
              <div
                className={`relative z-10 ${fx.slowReveal ? "card-reveal-slow holo-slow" : "card-reveal"} holo-shimmer max-w-sm overflow-hidden rounded-2xl border border-white/20 bg-black/30`}
                style={{ boxShadow: `0 0 28px ${fx.glow}, 0 0 64px ${fx.glow}` }}
                data-testid="demo-reveal-card"
                data-tier={result.tier}
              >
                <img
                  src={result.card.image}
                  alt={result.card.name}
                  className="max-h-[28rem] w-full object-contain"
                />
              </div>
            </div>
            <Badge className={`${rarityBadgeClass(result.tier)} glow-pulse px-3 py-1 text-sm`}>
              {TIER_LABEL[result.tier] ?? result.tier}
            </Badge>
            <div className="space-y-1">
              <h2 className="text-xl font-medium text-balance sm:text-2xl">{result.card.name}</h2>
              {result.card.grade ? (
                <p className="text-sm text-muted-foreground">{result.card.grade}</p>
              ) : null}
              <p className="text-3xl tabular-nums text-[#FFD36A]">
                <AnimatedUsd micros={Math.round(result.card.insuredValue * 1_000_000)} />
              </p>
              <p className="text-xs text-muted-foreground">
                Insured value · official Collector Crypt inventory
              </p>
            </div>

            <a
              href={BLOCKRIPS_REF}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gacha mt-2 inline-flex h-16 w-full items-center justify-center rounded-xl px-6 text-xl"
            >
              Play for real on BlockRips
            </a>
            <button
              type="button"
              onClick={rip}
              className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Rip again
            </button>
          </section>
        ) : null}

        {phase === "idle" ? (
          <Button
            type="button"
            onClick={rip}
            disabled={!machine}
            className="btn-gacha h-20 w-full max-w-md text-2xl sm:h-24 sm:text-3xl"
          >
            Gacha!
          </Button>
        ) : null}

        {ripError ? (
          <p role="alert" className="text-sm text-rose-200">
            {ripError}
          </p>
        ) : null}

        {phase !== "reveal" ? (
          <p className="max-w-md text-center text-xs leading-5 text-muted-foreground">
            Odds, values, names, and images come from the live Collector Crypt gacha API for this
            pack. After the reveal, play for real on BlockRips.
          </p>
        ) : null}
      </main>
    </div>
  )
}
