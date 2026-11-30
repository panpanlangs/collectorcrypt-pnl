"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import type { DemoMachine, DemoRip, Tier } from "@/lib/demo-pack-types"

const BLOCKRIPS_REF = "https://blockrips.com/r/panpanlangs"
const TIER_LABEL: Record<Tier, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
}

function formatUsd(value: number): string {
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
  if (range.end == null) return `${formatUsd(range.start)}+`
  return `${formatUsd(range.start)} – ${formatUsd(range.end)}`
}

export function DemoPack() {
  const [machine, setMachine] = useState<DemoMachine | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [ripError, setRipError] = useState<string | null>(null)
  const [ripping, setRipping] = useState(false)
  const [result, setResult] = useState<DemoRip | null>(null)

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

  async function rip() {
    if (ripping) return
    setRipError(null)
    setRipping(true)
    setResult(null)
    const started = Date.now()
    try {
      const response = await fetch("/api/demo-pack/rip", { method: "POST" })
      const body = (await response.json()) as DemoRip & { error?: string }
      if (!response.ok) throw new Error(body.error || "Could not rip a demo pack.")
      const wait = Math.max(0, 700 - (Date.now() - started))
      if (wait) await new Promise((resolve) => window.setTimeout(resolve, wait))
      setResult(body)
      if (body.machine) setMachine(body.machine)
    } catch (error: unknown) {
      setRipError(error instanceof Error ? error.message : "Could not rip a demo pack.")
    } finally {
      setRipping(false)
    }
  }

  const revealed = Boolean(result && !ripping)

  return (
    <div className="relative min-h-full">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,oklch(0.45_0.08_90/0.22),transparent_60%)]" />
      <main className="relative mx-auto flex w-full max-w-xl flex-col items-center gap-6 px-4 py-10 sm:px-6 sm:py-14">
        <header className="flex w-full flex-col items-center gap-3 text-center">
          <p className="text-xs font-medium tracking-[0.18em] text-[#E4C27A] uppercase">
            Free demo · no wallet
          </p>
          <h1 className="font-display text-4xl leading-none text-balance sm:text-5xl">
            {machine?.name ?? "Grail Pokémon Gacha Pack"}
          </h1>
          <p className="max-w-md text-sm leading-6 text-muted-foreground sm:text-base">
            A free look at the official ${machine?.price ?? 1000} Collector Crypt pack, using live
            odds and real cards. Nothing is purchased, and no card is awarded.
          </p>
          <Link href="/" className="text-sm text-[#E4C27A] underline-offset-4 hover:underline">
            Back to PnL checker
          </Link>
        </header>

        {loadError ? (
          <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {loadError}
          </p>
        ) : null}

        {machine && !revealed ? (
          <ul className="grid w-full grid-cols-2 gap-2 text-left sm:grid-cols-4">
            {(["common", "uncommon", "rare", "epic"] as Tier[]).map((tier) => (
              <li
                key={tier}
                className="rounded-xl border border-border bg-card/70 px-3 py-2"
              >
                <p className="text-xs font-medium text-foreground">{TIER_LABEL[tier]}</p>
                <p className="text-sm tabular-nums text-[#E4C27A]">{formatOdds(machine.odds[tier])}</p>
                <p className="text-[11px] leading-4 text-muted-foreground">
                  {rangeLabel(machine.tierRanges[tier])}
                </p>
              </li>
            ))}
          </ul>
        ) : null}

        {ripping ? (
          <div className="flex flex-col items-center gap-3 py-8">
            {machine?.image ? (
              <img
                src={machine.image}
                alt=""
                className="h-44 w-auto animate-pulse object-contain sm:h-56"
              />
            ) : (
              <div className="h-44 w-32 animate-pulse rounded-xl bg-muted sm:h-56" />
            )}
            <p className="text-sm text-muted-foreground">Ripping a live pack…</p>
          </div>
        ) : null}

        {revealed && result ? (
          <section className="flex w-full flex-col items-center gap-4 text-center">
            <p className="text-xs font-medium tracking-[0.18em] text-[#E4C27A] uppercase">
              {TIER_LABEL[result.tier]}
            </p>
            <img
              src={result.card.image}
              alt={result.card.name}
              className="max-h-[28rem] w-full max-w-sm rounded-2xl border border-border bg-black/30 object-contain shadow-2xl"
            />
            <div className="space-y-1">
              <h2 className="text-xl font-medium text-balance sm:text-2xl">{result.card.name}</h2>
              {result.card.grade ? (
                <p className="text-sm text-muted-foreground">{result.card.grade}</p>
              ) : null}
              <p className="text-2xl tabular-nums text-[#E4C27A]">
                {formatUsd(result.card.insuredValue)}
              </p>
              <p className="text-xs text-muted-foreground">Insured value · official Collector Crypt inventory</p>
            </div>

            <a
              href={BLOCKRIPS_REF}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex h-14 w-full items-center justify-center rounded-xl bg-primary px-6 text-lg font-medium text-primary-foreground shadow-[0_0_40px_oklch(0.86_0.09_90/0.25)] transition hover:bg-primary/80"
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

        {!revealed && !ripping ? (
          <Button
            type="button"
            onClick={rip}
            disabled={!machine || ripping}
            className="h-16 w-full max-w-md text-xl font-medium sm:h-20 sm:text-2xl"
          >
            Rip Demo Pack
          </Button>
        ) : null}

        {ripError ? (
          <p role="alert" className="text-sm text-rose-200">
            {ripError}
          </p>
        ) : null}

        {!revealed ? (
          <p className="max-w-md text-center text-xs leading-5 text-muted-foreground">
            Odds, values, names, and images come from the live Collector Crypt gacha API for this
            pack. After the reveal you can open a real pack on BlockRips.
          </p>
        ) : null}
      </main>
    </div>
  )
}
