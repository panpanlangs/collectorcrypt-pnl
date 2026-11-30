import type { Metadata } from "next"
import { Suspense } from "react"
import { Dashboard } from "@/components/dashboard"
import { SiteLinks } from "@/components/site-links"
import { Skeleton } from "@/components/ui/skeleton"
import { isSolanaAddress } from "@/lib/collectorcrypt"
import { shortWallet } from "@/lib/money"
import { SHARE_SITE_ORIGIN, shareUrl } from "@/lib/share"

type SharePageProps = {
  params: Promise<{ wallet: string }>
}

export async function generateMetadata({ params }: SharePageProps): Promise<Metadata> {
  const { wallet } = await params
  if (!isSolanaAddress(wallet)) {
    return {
      title: "Collector Crypt PnL",
      twitter: { card: "summary_large_image" },
    }
  }
  const short = shortWallet(wallet)
  const title = `${short} · Collector Crypt PnL`
  const description = `Cash profit and loss for ${short} on Collector Crypt.`
  const url = shareUrl(wallet)
  return {
    title,
    description,
    metadataBase: new URL(SHARE_SITE_ORIGIN),
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Collector Crypt PnL",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

function ShareFallback() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-4 h-24 w-full" />
    </div>
  )
}

async function ShareDashboard({ params }: SharePageProps) {
  const { wallet } = await params
  return <Dashboard walletOverride={wallet} />
}

export default function SharePage({ params }: SharePageProps) {
  return (
    <>
      <Suspense fallback={<ShareFallback />}>
        <ShareDashboard params={params} />
      </Suspense>
      <SiteLinks />
    </>
  )
}
