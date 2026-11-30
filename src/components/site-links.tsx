"use client"

import { useState, type ReactNode } from "react"
import { Check, Copy, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"

export const DONATION_ADDRESS = "DZK7Tvr4Qv8FHTq2ruA4g4VF9CfGu3yaHAMCsoLdskGJ"
export const GITHUB_REPO_URL = "https://github.com/panpanlangs/collectorcrypt-pnl"
export const X_PROFILE_URL = "https://x.com/panpanlangs"
export const BLOCKRIPS_REF_URL = "https://blockrips.com/r/panpanlangs"
export const FOMO_REF_URL = "https://fomo.family/r/panpanlangs"

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[#E4C27A] underline-offset-4 hover:underline"
    >
      {children}
    </a>
  )
}

export function SiteLinks() {
  const [copied, setCopied] = useState(false)

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(DONATION_ADDRESS)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <footer className="relative mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
      <section className="rounded-xl border border-border bg-card/70 px-5 py-6 sm:px-6">
        <h2 className="text-xs font-medium tracking-[0.18em] text-[#E4C27A] uppercase">
          Support / Links
        </h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          <div className="space-y-2 text-sm leading-6 text-muted-foreground">
            <h3 className="font-medium text-foreground">Rip on BlockRips</h3>
            <p>
              Open packs of real graded cards on BlockRips.{" "}
              <TextLink href={BLOCKRIPS_REF_URL}>Sign up with this referral link</TextLink> before
              your first rip to get 10% extra Rip Points on your own paid rips for 30 days. While
              BlockRips offers it, new players can also open one referral Mystery Pack of locked Rip
              Points, which unlock if you rip a paid pack bought within 7 days of opening it.
            </p>
          </div>

          <div className="space-y-2 text-sm leading-6 text-muted-foreground">
            <h3 className="font-medium text-foreground">Trade on fomo</h3>
            <p>
              fomo is a social crypto trading app.{" "}
              <TextLink href={FOMO_REF_URL}>Sign up with this referral link</TextLink> before your
              first trade for a 10% discount on the standard trading fee (0.50% down to 0.45%). The
              0.05% rate on lowered-fee tokens and the fixed fees on small Solana trades stay the
              same.
            </p>
          </div>

          <div className="space-y-2 text-sm leading-6 text-muted-foreground">
            <h3 className="font-medium text-foreground">Links</h3>
            <ul className="space-y-1.5">
              <li>
                <TextLink href={X_PROFILE_URL}>Follow me on X</TextLink>
                <span> (@panpanlangs)</span>
              </li>
              <li>
                <TextLink href={GITHUB_REPO_URL}>View on GitHub</TextLink>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-sm leading-6 text-muted-foreground">
            <h3 className="font-medium text-foreground">Support this tool</h3>
            <p>Donations in SOL, or gacha packs and cards, can be sent to this Solana address:</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="min-w-0 flex-1 break-all rounded-lg border border-border bg-background/60 px-3 py-2 font-mono text-xs text-foreground">
                {DONATION_ADDRESS}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 self-start"
                onClick={copyAddress}
                aria-label="Copy donation address"
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </footer>
  )
}

export function GitHubHeaderLink({ className = "" }: { className?: string }) {
  return (
    <a
      href={GITHUB_REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 text-sm text-[#E4C27A] underline-offset-4 hover:underline ${className}`}
    >
      View on GitHub
      <ExternalLink className="size-3" aria-hidden="true" />
    </a>
  )
}
