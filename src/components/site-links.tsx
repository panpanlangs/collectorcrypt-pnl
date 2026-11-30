"use client"

import { useState, type ReactNode } from "react"
import { Check, Copy, ExternalLink, Package, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"

export const DONATION_ADDRESS = "DZK7Tvr4Qv8FHTq2ruA4g4VF9CfGu3yaHAMCsoLdskGJ"
export const GITHUB_REPO_URL = "https://github.com/panpanlangs/collectorcrypt-pnl"
export const X_PROFILE_URL = "https://x.com/panpanlangs"
export const BLOCKRIPS_REF_URL = "https://blockrips.com/r/panpanlangs"
export const FOMO_REF_URL = "https://fomo.family/r/panpanlangs"

export function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
    </svg>
  )
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.523 2 12 2z" />
    </svg>
  )
}

function LinkButton({
  href,
  icon,
  children,
  variant,
}: {
  href: string
  icon: ReactNode
  children: ReactNode
  variant: "solid" | "solid-alt" | "outline"
}) {
  const style =
    variant === "solid"
      ? "btn-support btn-support-solid"
      : variant === "solid-alt"
        ? "btn-support btn-support-solid-alt"
        : "btn-support btn-support-outline"
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={style}>
      {icon}
      <span>{children}</span>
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
          <div className="space-y-3 text-sm leading-6 text-muted-foreground">
            <h3 className="font-medium text-foreground">Rip on BlockRips</h3>
            <p>
              Open packs of real graded cards on BlockRips. Sign up before your first rip to get
              10% extra Rip Points on your own paid rips for 30 days. While BlockRips offers it,
              new players can also open one referral Mystery Pack of locked Rip Points, which unlock
              if you rip a paid pack bought within 7 days of opening it.
            </p>
            <LinkButton
              href={BLOCKRIPS_REF_URL}
              variant="solid"
              icon={<Package className="size-4" aria-hidden="true" />}
            >
              Sign up on BlockRips
            </LinkButton>
          </div>

          <div className="space-y-3 text-sm leading-6 text-muted-foreground">
            <h3 className="font-medium text-foreground">Trade on fomo</h3>
            <p>
              fomo is a social crypto trading app. Join before your first trade for a 10% discount
              on the standard trading fee (0.50% down to 0.45%). The 0.05% rate on lowered-fee
              tokens and the fixed fees on small Solana trades stay the same.
            </p>
            <LinkButton
              href={FOMO_REF_URL}
              variant="solid-alt"
              icon={<TrendingUp className="size-4" aria-hidden="true" />}
            >
              Join fomo
            </LinkButton>
          </div>

          <div className="space-y-3 text-sm leading-6 text-muted-foreground">
            <h3 className="font-medium text-foreground">Links</h3>
            <p>Follow along for updates, or open the source for this checker.</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <LinkButton
                href={X_PROFILE_URL}
                variant="outline"
                icon={<XIcon className="size-4" />}
              >
                Follow @panpanlangs on X
              </LinkButton>
              <LinkButton
                href={GITHUB_REPO_URL}
                variant="outline"
                icon={<GitHubIcon className="size-4" />}
              >
                View on GitHub
              </LinkButton>
            </div>
          </div>

          <div className="space-y-3 text-sm leading-6 text-muted-foreground">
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
